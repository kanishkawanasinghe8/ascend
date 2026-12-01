-- Ascend: starter schema. Run once in the Supabase SQL editor (or `supabase db push`).
-- Every table is private to its owner through row level security.

create table public.profiles (
  id             uuid primary key references auth.users (id) on delete cascade,
  display_name   text not null default '' check (char_length(display_name) <= 60),
  calorie_goal   integer not null default 2000 check (calorie_goal between 500 and 10000),
  monthly_budget numeric(14,2) not null default 0 check (monthly_budget >= 0),
  created_at     timestamptz not null default now()
);

create table public.food_entries (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  eaten_on   date not null,
  meal       text not null check (meal in ('breakfast','lunch','dinner','snack')),
  name       text not null check (char_length(name) between 1 and 120),
  calories   integer not null check (calories between 0 and 10000),
  protein_g  numeric(6,1) not null default 0 check (protein_g >= 0),
  carbs_g    numeric(6,1) not null default 0 check (carbs_g >= 0),
  fat_g      numeric(6,1) not null default 0 check (fat_g >= 0),
  created_at timestamptz not null default now()
);

create table public.workout_entries (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  performed_on date not null,
  exercise     text not null check (char_length(exercise) between 1 and 80),
  muscle_group text not null check (muscle_group in ('chest','back','shoulders','arms','legs','core')),
  sets         integer not null check (sets between 1 and 50),
  reps         integer not null check (reps between 1 and 200),
  weight_kg    numeric(6,2) not null default 0 check (weight_kg >= 0),
  created_at   timestamptz not null default now()
);

create table public.transactions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  occurred_on date not null,
  kind        text not null check (kind in ('income','expense')),
  category    text not null check (char_length(category) between 1 and 40),
  amount      numeric(14,2) not null check (amount > 0),
  note        text not null default '' check (char_length(note) <= 200),
  created_at  timestamptz not null default now()
);

create table public.targets (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title         text not null check (char_length(title) between 1 and 120),
  area          text not null check (area in ('health','fitness','money','personal')),
  start_value   numeric(14,2) not null default 0,
  current_value numeric(14,2) not null default 0,
  target_value  numeric(14,2) not null,
  unit          text not null default '' check (char_length(unit) <= 20),
  due_on        date,
  created_at    timestamptz not null default now(),
  check (target_value <> start_value)
);

create index food_entries_user_date    on public.food_entries    (user_id, eaten_on desc);
create index workout_entries_user_date on public.workout_entries (user_id, performed_on desc);
create index transactions_user_date    on public.transactions    (user_id, occurred_on desc);
create index targets_user              on public.targets         (user_id, created_at desc);

-- Row level security
alter table public.profiles        enable row level security;
alter table public.food_entries    enable row level security;
alter table public.workout_entries enable row level security;
alter table public.transactions    enable row level security;
alter table public.targets         enable row level security;

create policy "own profile" on public.profiles for all to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "own food" on public.food_entries for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own workouts" on public.workout_entries for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own transactions" on public.transactions for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own targets" on public.targets for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Signed-in users only; anonymous visitors get nothing.
revoke all on public.profiles, public.food_entries, public.workout_entries,
  public.transactions, public.targets from anon;
grant select, insert, update, delete on public.profiles, public.food_entries,
  public.workout_entries, public.transactions, public.targets to authenticated;
