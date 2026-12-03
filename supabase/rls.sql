-- BowLAGA: database functions, event sessions and row-level security.
--
-- Run in the Supabase SQL editor. Safe to re-run: it never changes an existing admin PIN, and it
-- rebuilds every policy on the game tables from scratch.
--
-- First run only: replace CHANGE-ME-NEW-ADMIN-PIN below with a new, long admin PIN. To change
-- the PIN later, run:
--   update private.admin_pin
--   set pin_hash = extensions.crypt('NEW-PIN', extensions.gen_salt('bf', 10)) where id = true;
--
-- After this runs, the anon key can only:
--   queue:          read rows, join as 'waiting' (name 2-16 chars) while no session is ready,
--                   leave while still 'waiting'
--   scores:         read rows, insert a plausible score for an approved player under that
--                   player's name and on that player's board (main, IT or CS)
--   event_sessions: read rows
-- Joining goes through join_queue. While a session is ready a valid session PIN is required and
-- leads to that session's waiting area; otherwise players join the normal admission queue. Everything an admin does goes through
-- the admin_* functions, which check the PIN on the server.

create extension if not exists pgcrypto with schema extensions;

-- 1. Admin PIN, stored as a bcrypt hash in a schema the API does not expose.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.admin_pin (
  id boolean primary key default true check (id),
  pin_hash text not null
);

insert into private.admin_pin (id, pin_hash)
values (true, extensions.crypt('CHANGE-ME-NEW-ADMIN-PIN', extensions.gen_salt('bf', 10)))
on conflict (id) do nothing;

create or replace function private.is_admin_pin(p_pin text)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1 from private.admin_pin where pin_hash = extensions.crypt(p_pin, pin_hash)
  );
$$;

revoke all on function private.is_admin_pin(text) from public;

-- 2. Event sessions (IT and CS).
--
-- A session is 'inactive' or 'ready', and both can be ready at once. A player who enters a ready
-- session's join PIN skips admission and waits in its waiting area. Start schedules round_starts_at a few seconds ahead so every waiting phone
-- can begin its 60-second round at the same moment; "in round" is derived from that time, so the
-- session is back to accepting the next group once the round window passes.

create table if not exists public.event_sessions (
  id text primary key check (id in ('IT', 'CS')),
  label text not null,
  state text not null default 'inactive' check (state in ('inactive', 'ready')),
  ready_at timestamptz,
  round_scheduled_at timestamptz,
  round_starts_at timestamptz
);

insert into public.event_sessions (id, label)
values ('IT', 'IT Session'), ('CS', 'CS Session')
on conflict (id) do nothing;

-- Earlier versions allowed only one ready session.
drop index if exists public.event_sessions_one_ready;

-- Join PINs live outside the API so players cannot read them. Each PIN picks one session, so the
-- two must differ.
create table if not exists private.event_session_codes (
  session_id text primary key references public.event_sessions (id),
  code text not null unique check (code ~ '^[A-Z0-9]{4,12}$')
);

alter table public.queue add column if not exists session_id text references public.event_sessions (id);
alter table public.scores add column if not exists session_id text references public.event_sessions (id);

-- Countdown lead before a round starts, and how long a round counts as running: the 60-second
-- round from src/game/config.ts plus time for slow phones to finish and submit.
create or replace function private.round_lead()
returns interval
language sql
immutable
as $$ select interval '6 seconds' $$;

create or replace function private.round_in_progress(p_round_starts_at timestamptz)
returns boolean
language sql
stable
set search_path = ''
as $$
  select p_round_starts_at is not null
    and clock_timestamp() < p_round_starts_at + interval '80 seconds';
$$;

revoke all on function private.round_lead() from public;
revoke all on function private.round_in_progress(timestamptz) from public;

-- Everything a waiting phone, the public board and the admin need, plus the server clock so
-- clients can correct for their own clock being off. Times are epoch milliseconds.
create or replace function public.event_session_status()
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select json_build_object(
    'server_now', floor(extract(epoch from clock_timestamp()) * 1000),
    'sessions', coalesce(json_agg(json_build_object(
      'id', s.id,
      'label', s.label,
      'state', s.state,
      'round_starts_at', floor(extract(epoch from s.round_starts_at) * 1000),
      'in_round', s.state = 'ready' and private.round_in_progress(s.round_starts_at),
      'joined', (
        select count(*)
        from public.queue q
        where q.session_id = s.id
          and q.created_at > greatest(s.ready_at, s.round_scheduled_at)
      )
    ) order by s.id), '[]'::json)
  )
  from public.event_sessions s;
$$;

-- Format used for join PINs everywhere: trimmed and upper case, so "ab12 " matches "AB12".
create or replace function private.normalize_code(p_code text)
returns text
language sql
immutable
as $$ select upper(btrim(coalesce(p_code, ''))) $$;

revoke all on function private.normalize_code(text) from public;

-- While any session is ready, a PIN is required and leads straight into that session's waiting
-- area. With no session ready, players join the normal admission queue.
drop function if exists public.join_queue(text);

create or replace function public.join_queue(p_name text, p_code text default null)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := btrim(p_name);
  v_code text := private.normalize_code(p_code);
  v_session public.event_sessions;
  v_row public.queue;
begin
  if char_length(v_name) not between 2 and 16 then
    raise exception 'Name must be 2-16 characters' using errcode = '22023';
  end if;

  if v_code = '' then
    if exists (select 1 from public.event_sessions where state = 'ready') then
      raise exception 'Enter your session PIN to join.' using errcode = '22023';
    end if;
    insert into public.queue (name, status) values (v_name, 'waiting') returning * into v_row;
  else
    select s.* into v_session
    from private.event_session_codes c
    join public.event_sessions s on s.id = c.session_id
    where c.code = v_code;

    if not found then
      raise exception 'That session PIN is not right. Go back and check it with the organizers.'
        using errcode = '22023';
    end if;
    if v_session.state <> 'ready' then
      raise exception 'The % is not open yet. Wait for the organizers.', v_session.label
        using errcode = '22023';
    end if;

    insert into public.queue (name, status, session_id)
    values (v_name, 'approved', v_session.id)
    returning * into v_row;
  end if;

  return json_build_object('id', v_row.id, 'status', v_row.status, 'session_id', v_row.session_id);
end;
$$;

-- 3. Admin actions, callable with the anon key but only with the right PIN.

create or replace function public.admin_check_pin(p_pin text)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select private.is_admin_pin(p_pin);
$$;

create or replace function public.admin_set_queue_status(p_pin text, p_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin_pin(p_pin) then
    raise exception 'Invalid admin PIN' using errcode = '28P01';
  end if;
  if p_status not in ('approved', 'rejected') then
    raise exception 'Status must be approved or rejected, got %', p_status using errcode = '22023';
  end if;

  update public.queue set status = p_status where id = p_id;
end;
$$;

-- Deletes by run_id, or every score of a player when given a player_id,
-- matching what the admin dashboard's DELETE button does today.
create or replace function public.admin_delete_score(p_pin text, p_id text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin_pin(p_pin) then
    raise exception 'Invalid admin PIN' using errcode = '28P01';
  end if;

  delete from public.scores where run_id = p_id or player_id::text = p_id;
end;
$$;

-- Manual entry, e.g. re-entering a real score whose submission failed at the event.
-- Uses the same bounds as player submissions so a typo cannot put an impossible score up.
-- p_session_id picks the board: null for the main board, 'IT' or 'CS' for a session board.
drop function if exists public.admin_add_score(text, text, integer, integer);

create or replace function public.admin_add_score(
  p_pin text,
  p_name text,
  p_score integer,
  p_best_streak integer,
  p_session_id text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := btrim(p_name);
  v_player_id uuid;
begin
  if not private.is_admin_pin(p_pin) then
    raise exception 'Invalid admin PIN' using errcode = '28P01';
  end if;
  if char_length(v_name) not between 2 and 16 then
    raise exception 'Name must be 2-16 characters' using errcode = '22023';
  end if;
  if p_score not between 0 and 250000 or p_score % 50 <> 0 then
    raise exception 'Score must be 0-250000 and a multiple of 50' using errcode = '22023';
  end if;
  if p_best_streak not between 0 and 20 then
    raise exception 'Streak must be 0-20' using errcode = '22023';
  end if;
  if p_session_id is not null
    and not exists (select 1 from public.event_sessions where id = p_session_id) then
    raise exception 'Unknown session %', p_session_id using errcode = '22023';
  end if;

  -- scores.player_id references queue.id, so a manual entry gets its own approved queue row.
  insert into public.queue (name, status, session_id)
  values (v_name, 'approved', p_session_id)
  returning id into v_player_id;

  insert into public.scores (player_id, display_name, score, best_streak, run_id, session_id)
  values (v_player_id, v_name, p_score, p_best_streak, gen_random_uuid()::text, p_session_id);
end;
$$;

create or replace function public.admin_set_event_session_state(
  p_pin text,
  p_id text,
  p_state text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin_pin(p_pin) then
    raise exception 'Invalid admin PIN' using errcode = '28P01';
  end if;
  if p_state not in ('inactive', 'ready') then
    raise exception 'State must be inactive or ready, got %', p_state using errcode = '22023';
  end if;

  if p_state = 'ready' then
    if not exists (select 1 from private.event_session_codes where session_id = p_id) then
      raise exception 'Set a join PIN for this session first.' using errcode = '22023';
    end if;

    update public.event_sessions
    set state = 'ready', ready_at = clock_timestamp()
    where id = p_id and state <> 'ready';
  else
    update public.event_sessions set state = 'inactive' where id = p_id;
  end if;

  if not found and not exists (select 1 from public.event_sessions where id = p_id) then
    raise exception 'Unknown session %', p_id using errcode = '22023';
  end if;
end;
$$;

create or replace function public.admin_set_event_session_code(
  p_pin text,
  p_id text,
  p_code text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text := private.normalize_code(p_code);
begin
  if not private.is_admin_pin(p_pin) then
    raise exception 'Invalid admin PIN' using errcode = '28P01';
  end if;
  if not exists (select 1 from public.event_sessions where id = p_id) then
    raise exception 'Unknown session %', p_id using errcode = '22023';
  end if;
  if v_code !~ '^[A-Z0-9]{4,12}$' then
    raise exception 'A join PIN is 4-12 letters or digits.' using errcode = '22023';
  end if;

  insert into private.event_session_codes (session_id, code)
  values (p_id, v_code)
  on conflict (session_id) do update set code = excluded.code;
exception
  when unique_violation then
    raise exception 'The other session already uses that PIN. Pick a different one.'
      using errcode = '22023';
end;
$$;

-- Every session's join PIN, or null where none is set, for the admin's Sessions tab.
create or replace function public.admin_event_session_codes(p_pin text)
returns json
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin_pin(p_pin) then
    raise exception 'Invalid admin PIN' using errcode = '28P01';
  end if;

  return (
    select coalesce(json_object_agg(s.id, c.code), '{}'::json)
    from public.event_sessions s
    left join private.event_session_codes c on c.session_id = s.id
  );
end;
$$;

create or replace function public.admin_start_event_session(p_pin text, p_id text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_session public.event_sessions;
begin
  if not private.is_admin_pin(p_pin) then
    raise exception 'Invalid admin PIN' using errcode = '28P01';
  end if;

  -- Row lock: a second Start racing this one waits, then sees the round and refuses, so a
  -- countdown already running on players' phones is never moved.
  select * into v_session from public.event_sessions where id = p_id for update;

  if not found then
    raise exception 'Unknown session %', p_id using errcode = '22023';
  end if;
  if v_session.state <> 'ready' then
    raise exception 'Set % to ready before starting it.', v_session.label using errcode = '22023';
  end if;
  if private.round_in_progress(v_session.round_starts_at) then
    raise exception 'A % round is already running.', v_session.label using errcode = '22023';
  end if;

  update public.event_sessions
  set round_scheduled_at = clock_timestamp(),
      round_starts_at = clock_timestamp() + private.round_lead()
  where id = p_id;
end;
$$;

revoke all on function public.event_session_status() from public;
revoke all on function public.join_queue(text, text) from public;
revoke all on function public.admin_set_event_session_code(text, text, text) from public;
revoke all on function public.admin_event_session_codes(text) from public;
revoke all on function public.admin_check_pin(text) from public;
revoke all on function public.admin_set_queue_status(text, uuid, text) from public;
revoke all on function public.admin_delete_score(text, text) from public;
revoke all on function public.admin_add_score(text, text, integer, integer, text) from public;
revoke all on function public.admin_set_event_session_state(text, text, text) from public;
revoke all on function public.admin_start_event_session(text, text) from public;
grant execute on function public.event_session_status() to anon, authenticated;
grant execute on function public.join_queue(text, text) to anon, authenticated;
grant execute on function public.admin_set_event_session_code(text, text, text)
  to anon, authenticated;
grant execute on function public.admin_event_session_codes(text) to anon, authenticated;
grant execute on function public.admin_check_pin(text) to anon, authenticated;
grant execute on function public.admin_set_queue_status(text, uuid, text) to anon, authenticated;
grant execute on function public.admin_delete_score(text, text) to anon, authenticated;
grant execute on function public.admin_add_score(text, text, integer, integer, text)
  to anon, authenticated;
grant execute on function public.admin_set_event_session_state(text, text, text)
  to anon, authenticated;
grant execute on function public.admin_start_event_session(text, text) to anon, authenticated;

-- 4. Row-level security.

alter table public.queue enable row level security;
alter table public.scores enable row level security;
alter table public.event_sessions enable row level security;

-- Policies are OR-ed together, so any older permissive policy (e.g. "allow all") would undo the
-- ones below. This file is the complete policy set for these tables: drop everything first.
do $$
declare
  p record;
begin
  for p in
    select policyname, tablename
    from pg_policies
    where schemaname = 'public' and tablename in ('queue', 'scores', 'event_sessions')
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end;
$$;

create policy "queue is readable"
  on public.queue for select
  to anon, authenticated
  using (true);

-- Normal admission queue only; joining a ready session goes through join_queue.
create policy "players join the queue as waiting"
  on public.queue for insert
  to anon, authenticated
  with check (
    status = 'waiting'
    and session_id is null
    and char_length(btrim(name)) between 2 and 16
    and not exists (select 1 from public.event_sessions where state = 'ready')
  );

-- Lets ConnectingScreen remove its own row on cancel or tab close.
create policy "players leave the queue while waiting"
  on public.queue for delete
  to anon, authenticated
  using (status = 'waiting');

-- No update policy: only admin_set_queue_status can change a status.

create policy "scores are readable"
  on public.scores for select
  to anon, authenticated
  using (true);

-- Bounds come from src/game/config.ts: points are multiples of 50 (100 per hit, 50 per spared
-- friendly, 250 penalty), the combo caps at 20, and a 60-second round cannot realistically pass
-- ~200,000. The score must land on the board of the queue entry it belongs to.
create policy "approved players submit plausible scores"
  on public.scores for insert
  to anon, authenticated
  with check (
    score between 0 and 250000
    and score % 50 = 0
    and best_streak between 0 and 20
    and exists (
      select 1
      from public.queue q
      where q.id = scores.player_id
        and q.status = 'approved'
        and q.name = scores.display_name
        and q.session_id is not distinct from scores.session_id
    )
  );

-- No update or delete policy on scores: only admin_delete_score can remove one.

create policy "event sessions are readable"
  on public.event_sessions for select
  to anon, authenticated
  using (true);

-- No write policy on event_sessions: only the admin_* session functions change them.

-- Make the new functions and columns visible to the API immediately.
notify pgrst, 'reload schema';
