-- Workout hub: steps, gym sessions with muscle detail, weekly body stats, water, AI trainer chat.

alter table public.profiles
  add column sex        text check (sex in ('male','female')),
  add column height_cm  numeric(5,1) check (height_cm between 100 and 250),
  add column step_goal  integer not null default 8000 check (step_goal between 500 and 100000);

-- One row per day; a new day starts at zero automatically.
create table public.step_days (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day     date not null,
  steps   integer not null default 0 check (steps between 0 and 200000),
  primary key (user_id, day)
);

-- Adds counted steps without losing ones saved from another device at the same time.
create function public.add_steps(p_day date, p_steps integer)
returns integer
language sql
security invoker
set search_path = ''
as $$
  insert into public.step_days (user_id, day, steps)
  values ((select auth.uid()), p_day, greatest(p_steps, 0))
  on conflict (user_id, day)
  do update set steps = least(public.step_days.steps + greatest(excluded.steps, 0), 200000)
  returning steps;
$$;
revoke execute on function public.add_steps(date, integer) from public, anon;
grant execute on function public.add_steps(date, integer) to authenticated;

create table public.gym_sessions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  performed_on date not null,
  raw_text     text not null check (char_length(raw_text) between 1 and 4000),
  created_at   timestamptz not null default now()
);

alter table public.workout_entries
  add column session_id        uuid references public.gym_sessions (id) on delete cascade,
  add column primary_muscles   text[] not null default '{}',
  add column secondary_muscles text[] not null default '{}';

create table public.body_stats (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  measured_on date not null,
  weight_kg   numeric(5,1) not null check (weight_kg between 20 and 400),
  arm_cm      numeric(4,1) check (arm_cm between 10 and 80),
  waist_cm    numeric(5,1) check (waist_cm between 40 and 250),
  created_at  timestamptz not null default now(),
  unique (user_id, measured_on)
);

create table public.water_days (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day     date not null,
  ml      integer not null default 0 check (ml between 0 and 20000),
  primary key (user_id, day)
);

create table public.chat_messages (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  role       text not null check (role in ('user','assistant')),
  content    text not null check (char_length(content) between 1 and 20000),
  created_at timestamptz not null default now()
);

create index gym_sessions_user_date   on public.gym_sessions   (user_id, performed_on desc);
create index workout_entries_session  on public.workout_entries (session_id);
create index body_stats_user_date     on public.body_stats     (user_id, measured_on desc);
create index chat_messages_user_time  on public.chat_messages  (user_id, created_at desc);

alter table public.step_days     enable row level security;
alter table public.gym_sessions  enable row level security;
alter table public.body_stats    enable row level security;
alter table public.water_days    enable row level security;
alter table public.chat_messages enable row level security;

create policy "own steps" on public.step_days for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own gym sessions" on public.gym_sessions for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own body stats" on public.body_stats for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own water" on public.water_days for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own chat" on public.chat_messages for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.step_days, public.gym_sessions, public.body_stats,
  public.water_days, public.chat_messages from anon;
grant select, insert, update, delete on public.step_days, public.gym_sessions,
  public.body_stats, public.water_days, public.chat_messages to authenticated;
