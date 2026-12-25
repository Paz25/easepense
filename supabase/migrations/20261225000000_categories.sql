-- User-managed categories ---------------------------------------------------
-- Until now categories were a fixed list in the app (src/types/transaction.ts)
-- and transactions stored the category's name. Each user now has their own
-- editable list, and transactions point at a row by id, so a rename shows up
-- on every transaction without touching them.

create table public.categories (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid()
                references auth.users (id) on delete cascade,
  type          text not null check (type in ('income', 'expense')),
  name          text not null check (char_length(name) between 1 and 40),
  -- Keys into the app's icon and colour lists (CATEGORY_ICONS /
  -- CATEGORY_COLORS); the app shows a neutral icon for an unknown key.
  icon          text not null,
  color         text not null,
  -- Expense only: the budget group it counts towards on the dashboard.
  expense_group text,
  created_at    timestamptz not null default now(),
  constraint categories_group check (
    (type = 'expense' and expense_group in ('Needs', 'Wants', 'Savings', 'Other'))
    or (type = 'income' and expense_group is null)
  ),
  -- Target of the transactions' (category_id, type) foreign key below.
  constraint categories_id_type_key unique (id, type)
);
-- Names are unique per user and type (any case), like wallet names.
create unique index categories_user_type_name_key
  on public.categories (user_id, type, lower(name));

alter table public.categories enable row level security;
create policy "own categories" on public.categories for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Default categories (the former fixed list) -------------------------------
-- `ord` is each row's position: created_at is spaced by a microsecond per
-- row so the list keeps this order (the app sorts by created_at); categories
-- added later come after them.
create function public.create_default_categories(uid uuid) returns void
language sql security definer set search_path = '' as $$
  insert into public.categories (user_id, type, name, icon, color, expense_group, created_at)
  select uid, d.type, d.name, d.icon, d.color, d.expense_group,
         now() + d.ord * interval '1 microsecond'
  from (values
    ( 1, 'expense', 'F&B',                 'utensils-crossed', 'red',    'Needs'),
    ( 2, 'expense', 'Snack & Coffee',      'coffee',           'brown',  'Wants'),
    ( 3, 'expense', 'Drink',               'cup-soda',         'teal',   'Wants'),
    ( 4, 'expense', 'Groceries',           'shopping-basket',  'green',  'Needs'),
    ( 5, 'expense', 'Shopping',            'shopping-bag',     'pink',   'Wants'),
    ( 6, 'expense', 'Utility',             'zap',              'amber',  'Needs'),
    ( 7, 'expense', 'Housing',             'house',            'brown',  'Needs'),
    ( 8, 'expense', 'Health',              'heart-pulse',      'red',    'Needs'),
    ( 9, 'expense', 'Transportation',      'car',              'blue',   'Needs'),
    (10, 'expense', 'Education',           'graduation-cap',   'violet', 'Needs'),
    (11, 'expense', 'Subscription',        'repeat',           'violet', 'Wants'),
    (12, 'expense', 'Entertainment',       'gamepad-2',        'pink',   'Wants'),
    (13, 'expense', 'Donation',            'hand-heart',       'red',    'Other'),
    (14, 'expense', 'Investment & Saving', 'piggy-bank',       'green',  'Savings'),
    (15, 'expense', 'Cash Out',            'banknote',         'gray',   'Other'),
    (16, 'expense', 'Admin Fee',           'receipt',          'gray',   'Other'),
    (17, 'expense', 'Tax',                 'landmark',         'amber',  'Other'),
    (18, 'expense', 'Miscellaneous',       'ellipsis',         'gray',   'Other'),
    (19, 'expense', 'Account Transfer',    'send',             'blue',   'Other'),
    (20, 'income',  'Salary',              'briefcase',        'green',  null),
    (21, 'income',  'Grant',               'gift',             'violet', null),
    (22, 'income',  'Saving',              'piggy-bank',       'teal',   null),
    (23, 'income',  'Investment',          'trending-up',      'green',  null),
    (24, 'income',  'Cash In',             'hand-coins',       'amber',  null),
    (25, 'income',  'Reimburse',           'rotate-ccw',       'blue',   null),
    (26, 'income',  'Account Transfer',    'send',             'blue',   null)
  ) as d(ord, type, name, icon, color, expense_group)
  on conflict do nothing;
$$;
-- Security definer and in the public schema, so the API would expose it:
-- nobody may call it directly (it could seed another user's account).
revoke execute on function public.create_default_categories(uuid)
  from public, anon, authenticated;

-- Every new account starts with the defaults, like its first wallet.
create function public.create_default_categories_for_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.create_default_categories(new.id);
  return new;
end $$;

create trigger on_auth_user_created_categories
  after insert on auth.users
  for each row execute function public.create_default_categories_for_new_user();

-- Existing accounts: the defaults, plus any name their transactions use that
-- isn't one (e.g. edited by hand), with the neutral look.
select public.create_default_categories(id) from auth.users;

insert into public.categories (user_id, type, name, icon, color, expense_group)
select distinct t.user_id, t.type, t.category, 'ellipsis', 'gray',
       case when t.type = 'expense' then 'Other' end
from public.transactions t
where t.category is not null
on conflict do nothing;

-- Transactions: category name → category id --------------------------------
alter table public.transactions add column category_id uuid;

update public.transactions t
set category_id = c.id
from public.categories c
where c.user_id = t.user_id
  and c.type = t.type
  and lower(c.name) = lower(t.category);

alter table public.transactions drop constraint transactions_shape;
alter table public.transactions drop column category;

-- (category_id, type) → (id, type): the category must exist and be of the
-- transaction's type. Transfers have no category_id, so it doesn't apply to
-- them. Restrict: a used category can't be deleted (deleted rows count too,
-- so restoring one never leaves it without a category).
alter table public.transactions
  add constraint transactions_category_fkey
  foreign key (category_id, type) references public.categories (id, type)
  on delete restrict;

alter table public.transactions add constraint transactions_shape check (
  (type in ('income', 'expense')
    and wallet_id is not null and category_id is not null
    and from_wallet_id is null and to_wallet_id is null)
  or
  (type = 'transfer'
    and wallet_id is null and category_id is null
    and from_wallet_id is not null and to_wallet_id is not null
    and from_wallet_id <> to_wallet_id)
);

-- The category filter and the delete check look transactions up by category.
create index transactions_category_idx on public.transactions (category_id);
