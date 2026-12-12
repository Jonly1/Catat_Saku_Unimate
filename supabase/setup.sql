-- CatatSaku: tabel + Row Level Security
-- Jalankan sekali di Supabase > SQL Editor > New query > Run.

-- ============ TABEL ============
create table if not exists public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  name       text not null default '' check (char_length(name) <= 80),
  nim        text not null default '' check (char_length(nim) <= 30),
  updated_at timestamptz not null default now()
);

create table if not exists public.settings (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  budget      bigint  not null default 0  check (budget between 0 and 999999999),
  reset_day   int     not null default 1  check (reset_day between 1 and 31),
  thr         int     not null default 20 check (thr between 1 and 100),
  remind      text    not null default '19:00' check (remind ~ '^[0-2][0-9]:[0-5][0-9]$'),
  daily_lock  boolean not null default true,
  daily_limit bigint  not null default 0  check (daily_limit between 0 and 999999999),
  custom      jsonb   not null default '[]'::jsonb,
  last_cat    text    not null default 'Makan & minum',
  updated_at  timestamptz not null default now()
);

create table if not exists public.transactions (
  user_id    uuid   not null default auth.uid() references auth.users(id) on delete cascade,
  id         bigint not null,
  type       text   not null check (type in ('in','out')),
  category   text   not null check (char_length(category) between 1 and 40),
  amount     bigint not null check (amount between 1 and 999999999),
  tx_date    date   not null,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);
create index if not exists transactions_user_date_idx on public.transactions (user_id, tx_date);

-- ============ ROW LEVEL SECURITY ============
alter table public.profiles     enable row level security;
alter table public.settings     enable row level security;
alter table public.transactions enable row level security;

-- Pengunjung yang belum login (role anon) tidak punya akses sama sekali
revoke all on public.profiles, public.settings, public.transactions from anon;
grant select, insert, update, delete on public.profiles, public.settings, public.transactions to authenticated;

-- profiles: hanya baris milik sendiri
drop policy if exists profiles_select_own on public.profiles;
drop policy if exists profiles_insert_own on public.profiles;
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_select_own on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy profiles_insert_own on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy profiles_update_own on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- settings: hanya baris milik sendiri
drop policy if exists settings_select_own on public.settings;
drop policy if exists settings_insert_own on public.settings;
drop policy if exists settings_update_own on public.settings;
drop policy if exists settings_delete_own on public.settings;
create policy settings_select_own on public.settings for select to authenticated using ((select auth.uid()) = user_id);
create policy settings_insert_own on public.settings for insert to authenticated with check ((select auth.uid()) = user_id);
create policy settings_update_own on public.settings for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy settings_delete_own on public.settings for delete to authenticated using ((select auth.uid()) = user_id);

-- transactions: hanya baris milik sendiri
drop policy if exists tx_select_own on public.transactions;
drop policy if exists tx_insert_own on public.transactions;
drop policy if exists tx_update_own on public.transactions;
drop policy if exists tx_delete_own on public.transactions;
create policy tx_select_own on public.transactions for select to authenticated using ((select auth.uid()) = user_id);
create policy tx_insert_own on public.transactions for insert to authenticated with check ((select auth.uid()) = user_id);
create policy tx_update_own on public.transactions for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy tx_delete_own on public.transactions for delete to authenticated using ((select auth.uid()) = user_id);

-- ============ AKUN BARU: buat profil + pengaturan otomatis ============
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, name, nim)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data->>'name', new.raw_user_meta_data->>'full_name', ''), 80),
    left(coalesce(new.raw_user_meta_data->>'nim', ''), 30)
  )
  on conflict (id) do nothing;

  insert into public.settings (user_id) values (new.id) on conflict (user_id) do nothing;
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
