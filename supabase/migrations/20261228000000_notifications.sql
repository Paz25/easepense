-- Raw notifications from the user's phone (POST /api/notifications) ----------
-- Kept exactly as received, so a parser that fails or changes can run again.
create table public.notifications (
  id          uuid primary key default gen_random_uuid(),
  -- No auth.uid() default: the phone has no login session, so the server
  -- fills this in itself.
  user_id     uuid not null references auth.users (id) on delete cascade,
  app         text not null check (app <> ''),
  title       text not null,
  body        text not null,
  -- pending: not turned into a transaction yet · done: it was · ignored: not one
  status      text not null default 'pending'
              check (status in ('pending', 'done', 'ignored')),
  received_at timestamptz not null default now()
);

-- RLS with no policy: only the server's secret key reaches this table. Add an
-- "own notifications" policy when a page needs to read it as the user.
alter table public.notifications enable row level security;
grant insert on public.notifications to service_role;
