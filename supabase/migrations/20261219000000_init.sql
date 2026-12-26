-- Wallets ----------------------------------------------------------------
create table public.wallets (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid()
                  references auth.users (id) on delete cascade,
  name            text not null check (char_length(name) between 1 and 40),
  opening_balance bigint not null default 0,
  created_at      timestamptz not null default now()
);
-- Quick add finds wallets by name, so names are unique per user (any case).
create unique index wallets_user_name_key on public.wallets (user_id, lower(name));

-- Transactions -----------------------------------------------------------
create table public.transactions (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid()
                 references auth.users (id) on delete cascade,
  type           text not null check (type in ('income', 'expense', 'transfer')),
  date           date not null,
  time           time not null,
  name           text not null check (name <> ''),
  amount         bigint not null check (amount > 0),
  note           text,
  image_url      text,
  -- income / expense only
  wallet_id      uuid references public.wallets (id) on delete restrict,
  category       text,
  -- transfer only
  from_wallet_id uuid references public.wallets (id) on delete restrict,
  to_wallet_id   uuid references public.wallets (id) on delete restrict,
  created_at     timestamptz not null default now(),
  deleted_at     timestamptz,
  constraint transactions_shape check (
    (type in ('income', 'expense')
      and wallet_id is not null and category is not null
      and from_wallet_id is null and to_wallet_id is null)
    or
    (type = 'transfer'
      and wallet_id is null and category is null
      and from_wallet_id is not null and to_wallet_id is not null
      and from_wallet_id <> to_wallet_id)
  )
);
create index transactions_user_date_idx
  on public.transactions (user_id, date desc) where deleted_at is null;

-- Wallet balances (replaces summarizeWallets in JS) ------------------------
create view public.wallet_summaries with (security_invoker = true) as
select
  w.id, w.name, w.opening_balance, w.created_at,
  (w.opening_balance + coalesce(sum(case
     when t.type = 'income'   and t.wallet_id      = w.id then  t.amount
     when t.type = 'expense'  and t.wallet_id      = w.id then -t.amount
     when t.type = 'transfer' and t.to_wallet_id   = w.id then  t.amount
     when t.type = 'transfer' and t.from_wallet_id = w.id then -t.amount
   end), 0))::bigint as balance,
  count(t.id)::int as transaction_count
from public.wallets w
left join public.transactions t
  on t.deleted_at is null
 and w.id in (t.wallet_id, t.from_wallet_id, t.to_wallet_id)
group by w.id;

-- Every new account starts with one wallet --------------------------------
create function public.create_default_wallet() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.wallets (user_id, name) values (new.id, 'Cash');
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.create_default_wallet();

-- Row Level Security: each user sees only their own rows -------------------
alter table public.wallets enable row level security;
alter table public.transactions enable row level security;

create policy "own wallets" on public.wallets for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own transactions" on public.transactions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
