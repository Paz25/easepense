-- Wallets get an icon and a colour, like categories -------------------------
-- Same keys as categories (CATEGORY_ICONS / CATEGORY_COLORS in the app); the
-- app draws a neutral circle for an unknown key. Existing wallets, and the
-- "Cash" wallet every new account starts with, get the defaults below.
alter table public.wallets
  add column icon  text not null default 'wallet',
  add column color text not null default 'gray';

-- The view lists its columns, so it needs the new ones too. `create or
-- replace` may only add columns at the end, hence icon/color last.
create or replace view public.wallet_summaries with (security_invoker = true) as
select
  w.id, w.name, w.opening_balance, w.created_at,
  (w.opening_balance + coalesce(sum(case
     when t.type = 'income'   and t.wallet_id      = w.id then  t.amount
     when t.type = 'expense'  and t.wallet_id      = w.id then -t.amount
     when t.type = 'transfer' and t.to_wallet_id   = w.id then  t.amount
     when t.type = 'transfer' and t.from_wallet_id = w.id then -t.amount
   end), 0))::bigint as balance,
  count(t.id)::int as transaction_count,
  w.icon, w.color
from public.wallets w
left join public.transactions t
  on t.deleted_at is null
 and w.id in (t.wallet_id, t.from_wallet_id, t.to_wallet_id)
group by w.id;
