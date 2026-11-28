-- Workout tracker schema for Supabase.
-- Run this once in the Supabase dashboard: SQL Editor > New query > paste > Run.
-- Every table is locked so each signed-in person can only see and change their own rows.

create table if not exists public.blocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  start_date date not null default current_date,
  weeks int not null default 12 check (weeks between 1 and 52),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.days (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  block_id uuid not null references public.blocks(id) on delete cascade,
  position int not null,
  name text not null
);

create table if not exists public.exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  day_id uuid not null references public.days(id) on delete cascade,
  position int not null,
  code text not null default '',
  section text not null default '',
  name text not null,
  sets int not null check (sets between 1 and 20),
  reps text not null default '',
  tempo text not null default '',
  note text not null default '',
  -- Coach's rest after each set, in seconds. One entry per set.
  rest_seconds int[] not null default '{}'
);

create table if not exists public.set_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  week int not null check (week between 1 and 52),
  set_number int not null check (set_number between 1 and 20),
  weight numeric,
  reps int,
  -- Rest actually used after this set (may differ from the coach's figure).
  rest_seconds int,
  done boolean not null default false,
  logged_at timestamptz not null default now(),
  unique (exercise_id, week, set_number)
);

create index if not exists days_block_idx on public.days(block_id);
create index if not exists exercises_day_idx on public.exercises(day_id);
create index if not exists set_logs_exercise_idx on public.set_logs(exercise_id);

alter table public.blocks enable row level security;
alter table public.days enable row level security;
alter table public.exercises enable row level security;
alter table public.set_logs enable row level security;

do $$
declare t text;
begin
  foreach t in array array['blocks','days','exercises','set_logs'] loop
    execute format('drop policy if exists "own rows" on public.%I', t);
    execute format(
      'create policy "own rows" on public.%I for all to authenticated
         using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;

-- Tiny function the daily GitHub Action calls so the free project never
-- counts as inactive. It reads no user data.
create or replace function public.heartbeat()
returns text language sql stable as $$ select 'ok'::text $$;
grant execute on function public.heartbeat() to anon, authenticated;
