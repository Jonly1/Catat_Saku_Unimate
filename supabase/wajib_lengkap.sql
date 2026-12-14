
drop policy if exists tx_insert_own on public.transactions;
drop policy if exists tx_update_own on public.transactions;

create policy tx_insert_own on public.transactions for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.profiles p
                where p.id = (select auth.uid()) and btrim(p.name) <> '' and btrim(p.nim) <> '')
  );

create policy tx_update_own on public.transactions for update to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.profiles p
                where p.id = (select auth.uid()) and btrim(p.name) <> '' and btrim(p.nim) <> '')
  );

drop policy if exists settings_insert_own on public.settings;
drop policy if exists settings_update_own on public.settings;

create policy settings_insert_own on public.settings for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.profiles p
                where p.id = (select auth.uid()) and btrim(p.name) <> '' and btrim(p.nim) <> '')
  );

create policy settings_update_own on public.settings for update to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.profiles p
                where p.id = (select auth.uid()) and btrim(p.name) <> '' and btrim(p.nim) <> '')
  );
