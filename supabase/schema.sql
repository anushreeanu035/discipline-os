-- Discipline OS · Supabase schema for email accounts and cross-device sync.
--
-- Run this once in your project: Dashboard → SQL Editor → New query → Run.
-- It creates the table that holds one study record per account and locks it
-- so only its owner can read or write it.
--
-- The anon key in the app is public (it has to be, in a static site); these
-- policies are what actually keep people's records private.

create table if not exists public.records (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  snapshot   jsonb not null,
  saved_at   timestamptz not null default now(),
  device     text,
  updated_at timestamptz not null default now()
);

alter table public.records enable row level security;

drop policy if exists "read own record" on public.records;
create policy "read own record"
  on public.records for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "insert own record" on public.records;
create policy "insert own record"
  on public.records for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "update own record" on public.records;
create policy "update own record"
  on public.records for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Nobody deletes through the app; the row goes away with the account itself.

create index if not exists records_saved_at_idx on public.records (saved_at desc);
