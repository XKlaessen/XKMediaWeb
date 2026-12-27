-- Alleen beheerders mogen albums en foto's beheren; bezoekers zien alleen openbare albums.
-- Kan veilig opnieuw worden uitgevoerd.
begin;

-- Niet bereikbaar via de publieke API
create schema if not exists private;
grant usage on schema private to authenticated;

create table if not exists private.admins (
    user_id uuid primary key references auth.users (id) on delete cascade
);
alter table private.admins enable row level security;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (select 1 from private.admins where user_id = (select auth.uid()));
$$;
revoke all on function private.is_admin() from public;
grant execute on function private.is_admin() to authenticated;

alter table public.albums enable row level security;
alter table public.photos enable row level security;

drop policy if exists "Beheerder beheert albums" on public.albums;
create policy "Beheerder beheert albums" on public.albums
    for all to authenticated
    using ((select private.is_admin()))
    with check ((select private.is_admin()));

drop policy if exists "Beheerder beheert fotos" on public.photos;
create policy "Beheerder beheert fotos" on public.photos
    for all to authenticated
    using ((select private.is_admin()))
    with check ((select private.is_admin()));

drop policy if exists "Iedereen ziet openbare albums" on public.albums;
create policy "Iedereen ziet openbare albums" on public.albums
    for select to anon, authenticated
    using (is_public);

drop policy if exists "Iedereen ziet fotos van openbare albums" on public.photos;
create policy "Iedereen ziet fotos van openbare albums" on public.photos
    for select to anon, authenticated
    using (exists (select 1 from public.albums a where a.id = album_id and a.is_public));

commit;

-- Overzicht van alle regels, ook de regels die al bestonden
select tablename, policyname, cmd, roles, qual, with_check
from pg_policies
where schemaname = 'public' and tablename in ('albums', 'photos')
order by tablename, policyname;
