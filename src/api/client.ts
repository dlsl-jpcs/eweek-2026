import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  API_BASE,
  REQUEST_TIMEOUT_MS,
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
} from "./config";
import { ApiError, type ApiErrorCode } from "./types";

interface RequestOptions {
  method?: "GET" | "POST";
  body?: unknown;
  token?: string;
  signal?: AbortSignal;
}

const STATUS_CODES: Record<number, ApiErrorCode> = {
  401: "unauthorized",
  403: "unauthorized",
  422: "rejected_score",
};

let cachedClient: SupabaseClient | null = null;

function getSupabaseClient(): SupabaseClient {
  if (cachedClient) return cachedClient;
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    throw new ApiError(
      "server",
      "Supabase URL and anon key are not configured.",
    );
  }

  cachedClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  return cachedClient;
}

/** Thin typed fetch used by every live endpoint. */
export async function request<T>(
  path: string,
  { method = "GET", body, token, signal }: RequestOptions = {},
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  signal?.addEventListener("abort", () => controller.abort());

  try {
    if (API_BASE) {
      const response = await fetch(`${API_BASE}${path}`, {
        method,
        signal: controller.signal,
        headers: {
          ...(body ? { "Content-Type": "application/json" } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        const code =
          (payload?.code as ApiErrorCode | undefined) ??
          STATUS_CODES[response.status] ??
          "server";
        throw new ApiError(code, payload?.message ?? "Request failed.");
      }

      return (await response.json()) as T;
    }

    const client = getSupabaseClient();
    if (path === "/api/session" && method === "POST") {
      const { name } = body as { name?: string };
      if (!name || name.trim().length < 2) {
        throw new ApiError("invalid_name", "Name must be 2–16 characters.");
      }

      const { data: existingPlayer, error: playerError } = await client
        .from("players")
        .select("id, display_name")
        .eq("display_name", name.trim())
        .limit(1)
        .maybeSingle();
      if (playerError) throw new ApiError("server", playerError.message);

      const playerId = existingPlayer?.id ?? crypto.randomUUID();
      const displayName = name.trim();
      if (!existingPlayer) {
        const { error: insertError } = await client
          .from("players")
          .insert({ id: playerId, display_name: displayName });
        if (insertError) throw new ApiError("server", insertError.message);
      }

      const token = crypto.randomUUID();
      const { error: sessionError } = await client
        .from("player_sessions")
        .insert({
          player_id: playerId,
          token,
          status: "accepted",
          reason: null,
        });
      if (sessionError) throw new ApiError("server", sessionError.message);

      return { token, playerId, displayName } as T;
    }

    if (path === "/api/session/status" && method === "GET") {
      const sessionToken = token ?? "";
      const { data, error } = await client
        .from("player_sessions")
        .select("status, reason")
        .eq("token", sessionToken)
        .maybeSingle();
      if (error) throw new ApiError("server", error.message);
      if (!data) throw new ApiError("unauthorized", "Session expired.");
      return { state: data.status, reason: data.reason ?? undefined } as T;
    }

    if (path === "/api/scores" && method === "POST") {
      const payload = body as {
        score: number;
        bestStreak: number;
        kills: number;
        misses: number;
        friendlyHits: number;
        durationMs: number;
        runId: string;
        token: string;
      };
      const { data: sessionData, error: sessionError } = await client
        .from("player_sessions")
        .select("player_id")
        .eq("token", payload.token)
        .maybeSingle();
      if (sessionError) throw new ApiError("server", sessionError.message);
      if (!sessionData) throw new ApiError("unauthorized", "Session expired.");

      const { error: insertError } = await client.from("runs").insert({
        player_id: sessionData.player_id,
        run_id: payload.runId,
        score: payload.score,
        best_streak: payload.bestStreak,
        kills: payload.kills,
        misses: payload.misses,
        friendly_hits: payload.friendlyHits,
        duration_ms: payload.durationMs,
      });
      if (insertError) {
        if (insertError.code === "23505") {
          return {
            accepted: false,
            rank: null,
            reason: "Run already recorded.",
          } as T;
        }
        throw new ApiError("server", insertError.message);
      }

      const { data: ranked } = await client
        .from("runs")
        .select("player_id, score, best_streak")
        .order("score", { ascending: false })
        .order("best_streak", { ascending: false })
        .order("created_at", { ascending: true });
      const rank =
        (ranked ?? []).findIndex(
          (entry: { player_id: string }) =>
            entry.player_id === sessionData.player_id,
        ) + 1;
      return { accepted: true, rank: rank || null } as T;
    }

    if (path === "/api/leaderboard" && method === "GET") {
      const url = new URL(path, "https://local.test");
      const limit = Number(url.searchParams.get("limit") ?? "5");
      const playerId = url.searchParams.get("playerId") ?? "";
      const { data, error } = await client
        .from("runs")
        .select("player_id, score, best_streak, created_at")
        .order("score", { ascending: false })
        .order("best_streak", { ascending: false })
        .order("created_at", { ascending: true });
      if (error) throw new ApiError("server", error.message);

      const { data: playersData } = await client
        .from("players")
        .select("id, display_name");
      const playerNameMap = new Map(
        (playersData ?? []).map(
          (player: { id: string; display_name: string }) => [
            player.id,
            player.display_name,
          ],
        ),
      );

      const ranked = (data ?? []).map(
        (
          entry: {
            player_id: string;
            score: number;
            best_streak: number;
            created_at: string;
          },
          index: number,
        ) => ({
          playerId: entry.player_id,
          displayName: playerNameMap.get(entry.player_id) ?? entry.player_id,
          score: entry.score,
          bestStreak: entry.best_streak,
          rank: index + 1,
        }),
      );
      const entries = ranked.slice(0, limit);
      const me = playerId
        ? ranked.find(
            (entry: { playerId: string }) => entry.playerId === playerId,
          )
        : undefined;
      return { entries, me: me && me.rank > limit ? me : null } as T;
    }

    throw new ApiError("server", "Unsupported Supabase request path.");
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiError("timeout", "The request took too long.");
    }
    throw new ApiError("network", "Could not reach the server.");
  } finally {
    clearTimeout(timeout);
  }
}
