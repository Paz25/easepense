-- Per-user settings: one row per user, created on first save (upsert).
create table public.user_settings (
  user_id      uuid primary key default auth.uid()
               references auth.users (id) on delete cascade,
  -- The range last picked in the date filter; pages without ?from=&to= open on it.
  period_start date,
  period_end   date,
  updated_at   timestamptz not null default now(),
  constraint user_settings_period check (
    (period_start is null and period_end is null)
    or (period_start is not null and period_end is not null and period_start <= period_end)
  )
);

alter table public.user_settings enable row level security;

create policy "own settings" on public.user_settings for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
