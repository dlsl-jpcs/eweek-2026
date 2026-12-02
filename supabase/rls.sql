-- BowLAGA: row-level security for the queue and scores tables.
--
-- Run in the Supabase SQL editor. Safe to re-run.
-- Before running, replace CHANGE-ME-NEW-ADMIN-PIN below with a new, long admin PIN.
--
-- After this runs, the anon key can only:
--   queue:  read rows, join as 'waiting' (name 2-16 chars), leave while still 'waiting'
--   scores: read rows, insert a plausible score for an approved player under that player's name
-- Approving, rejecting, deleting and manually adding scores go through the admin_* functions,
-- which check the PIN on the server.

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
on conflict (id) do update set pin_hash = excluded.pin_hash;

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

-- 2. Admin actions, callable with the anon key but only with the right PIN.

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
create or replace function public.admin_add_score(
  p_pin text,
  p_name text,
  p_score integer,
  p_best_streak integer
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

  -- scores.player_id references queue.id, so a manual entry gets its own approved queue row.
  insert into public.queue (name, status)
  values (v_name, 'approved')
  returning id into v_player_id;

  insert into public.scores (player_id, display_name, score, best_streak, run_id)
  values (v_player_id, v_name, p_score, p_best_streak, gen_random_uuid()::text);
end;
$$;

revoke all on function public.admin_check_pin(text) from public;
revoke all on function public.admin_set_queue_status(text, uuid, text) from public;
revoke all on function public.admin_delete_score(text, text) from public;
revoke all on function public.admin_add_score(text, text, integer, integer) from public;
grant execute on function public.admin_check_pin(text) to anon, authenticated;
grant execute on function public.admin_set_queue_status(text, uuid, text) to anon, authenticated;
grant execute on function public.admin_delete_score(text, text) to anon, authenticated;
grant execute on function public.admin_add_score(text, text, integer, integer) to anon, authenticated;

-- 3. Row-level security.

alter table public.queue enable row level security;
alter table public.scores enable row level security;

-- Policies are OR-ed together, so any older permissive policy (e.g. "allow all") would undo the
-- ones below. This file is the complete policy set for both tables: drop everything first.
do $$
declare
  p record;
begin
  for p in
    select policyname, tablename
    from pg_policies
    where schemaname = 'public' and tablename in ('queue', 'scores')
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end;
$$;

create policy "queue is readable"
  on public.queue for select
  to anon, authenticated
  using (true);

create policy "players join the queue as waiting"
  on public.queue for insert
  to anon, authenticated
  with check (status = 'waiting' and char_length(btrim(name)) between 2 and 16);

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
-- friendly, 250 penalty),
-- the combo caps at 20, and a 60-second round cannot spawn enough hostiles to pass ~200,000.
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
      where q.id = player_id
        and q.status = 'approved'
        and q.name = display_name
    )
  );

-- No update or delete policy on scores: only admin_delete_score can remove one.
