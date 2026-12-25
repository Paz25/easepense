-- A transaction may only point at the same user's wallets and categories ---
-- Foreign key checks ignore RLS, so until now the save action first read the
-- user's wallets and categories to stop a request from using someone else's
-- id: one extra database round trip per save. Including user_id in each
-- foreign key lets the database enforce it, so the app can skip that read.
-- (A transaction's own user_id is always the caller's: it defaults to
-- auth.uid() and the RLS policy's `with check` refuses anything else.)

-- Targets for the composite keys below.
alter table public.wallets
  add constraint wallets_id_user_key unique (id, user_id);
alter table public.categories
  add constraint categories_id_type_user_key unique (id, type, user_id);

-- Wallets: replace the three single-column keys from the first migration.
alter table public.transactions
  drop constraint transactions_wallet_id_fkey,
  drop constraint transactions_from_wallet_id_fkey,
  drop constraint transactions_to_wallet_id_fkey;

-- Unused columns are null (an income's from/to, a transfer's wallet), and a
-- foreign key with a null column isn't checked, as before.
alter table public.transactions
  add constraint transactions_wallet_fkey
    foreign key (wallet_id, user_id) references public.wallets (id, user_id)
    on delete restrict,
  add constraint transactions_from_wallet_fkey
    foreign key (from_wallet_id, user_id) references public.wallets (id, user_id)
    on delete restrict,
  add constraint transactions_to_wallet_fkey
    foreign key (to_wallet_id, user_id) references public.wallets (id, user_id)
    on delete restrict;

-- Categories: same user, as well as same type.
alter table public.transactions
  drop constraint transactions_category_fkey;
alter table public.transactions
  add constraint transactions_category_fkey
    foreign key (category_id, type, user_id)
    references public.categories (id, type, user_id)
    on delete restrict;
-- The (id, type) key only served the old foreign key.
alter table public.categories drop constraint categories_id_type_key;
