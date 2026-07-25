create extension if not exists pgcrypto;

create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  display_name text not null unique,
  role text not null default 'player',
  created_at timestamptz not null default now()
);

create table if not exists public.access_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  is_used boolean not null default false,
  used_by_player_id uuid references public.players(id),
  used_at timestamptz
);

create table if not exists public.player_sessions (
  id uuid primary key default gen_random_uuid(),
  player_id uuid references public.players(id) on delete cascade,
  token text not null unique,
  status text not null default 'accepted',
  reason text,
  created_at timestamptz not null default now(),
  expires_at timestamptz
);

create table if not exists public.runs (
  id uuid primary key default gen_random_uuid(),
  player_id uuid references public.players(id) on delete cascade,
  run_id text not null unique,
  score integer not null,
  best_streak integer not null,
  kills integer not null,
  misses integer not null,
  friendly_hits integer not null,
  duration_ms integer not null,
  created_at timestamptz not null default now()
);

create index if not exists runs_score_idx on public.runs (score desc, best_streak desc, created_at asc);

alter table public.players enable row level security;
alter table public.access_codes enable row level security;
alter table public.player_sessions enable row level security;
alter table public.runs enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies where schemaname = 'public' and tablename = 'players' and policyname = 'players_read_all'
  ) then
    create policy players_read_all on public.players for select using (true);
  end if;

  if not exists (
    select 1 from pg_policies where schemaname = 'public' and tablename = 'players' and policyname = 'players_insert_all'
  ) then
    create policy players_insert_all on public.players for insert with check (true);
  end if;

  if not exists (
    select 1 from pg_policies where schemaname = 'public' and tablename = 'player_sessions' and policyname = 'sessions_read_all'
  ) then
    create policy sessions_read_all on public.player_sessions for select using (true);
  end if;

  if not exists (
    select 1 from pg_policies where schemaname = 'public' and tablename = 'player_sessions' and policyname = 'sessions_insert_all'
  ) then
    create policy sessions_insert_all on public.player_sessions for insert with check (true);
  end if;

  if not exists (
    select 1 from pg_policies where schemaname = 'public' and tablename = 'runs' and policyname = 'runs_read_all'
  ) then
    create policy runs_read_all on public.runs for select using (true);
  end if;

  if not exists (
    select 1 from pg_policies where schemaname = 'public' and tablename = 'runs' and policyname = 'runs_insert_all'
  ) then
    create policy runs_insert_all on public.runs for insert with check (true);
  end if;
end
$$;
