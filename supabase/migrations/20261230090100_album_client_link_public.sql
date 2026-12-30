-- Stap 2 van 2, zodra de nieuwe versie van de site live staat. De oude versie werkt hierna niet meer.
-- Een klantenlink geeft ook bij een openbaar album de functies van een privéalbum.

-- Bezoekers lezen alleen nog deze kolommen. De sleutel, het bericht voor de klant en de tijdstippen dus niet.
revoke select on public.albums from anon;
grant select (id, title, slug, is_public, created_at, intro_text) on public.albums to anon;

-- Wie is ingelogd, kan wel alle kolommen lezen. Daarom gelden de regels voor bezoekers niet meer voor
-- ingelogde gebruikers: van hen ziet alleen de beheerder albums.
drop policy "Lees alleen openbare albums" on public.albums; -- dubbel
drop policy "Lees fotos van openbare albums" on public.photos; -- dubbel
alter policy "Iedereen ziet openbare albums" on public.albums to anon;
alter policy "Iedereen ziet fotos van openbare albums" on public.photos to anon;

-- Het album van de sleutel, nu ook als het openbaar is
create or replace function private.album_for_key()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
    select a.id from public.albums a
    where a.access_key::text = (nullif(current_setting('request.headers', true), '')::json ->> 'x-album-key')
      and (a.expires_at is null or a.expires_at > now());
$$;
revoke all on function private.album_for_key() from public;
grant execute on function private.album_for_key() to anon;

-- Via de functie, want bezoekers kunnen de sleutel zelf niet meer lezen
alter policy "Klant ziet album met sleutel" on public.albums to anon
    using (id = (select private.album_for_key()));
alter policy "Klant ziet fotos met sleutel" on public.photos to anon
    using (album_id = (select private.album_for_key()));

create or replace function private.client_may_choose(p_photo_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (
        select 1
        from public.photos p
        join public.albums a on a.id = p.album_id
        where p.id = p_photo_id and a.favorites_enabled and a.id = private.album_for_key()
    );
$$;
revoke all on function private.client_may_choose(uuid) from public;
grant execute on function private.client_may_choose(uuid) to anon;

alter policy "Klant beheert favorieten met sleutel" on public.photo_favorites to anon
    using (private.client_may_choose(photo_id))
    with check (private.client_may_choose(photo_id));

-- De sleutels van openbare albums waren tot nu toe leesbaar, dus die krijgen een nieuwe
update public.albums set access_key = gen_random_uuid() where is_public;

-- Een sleutel is nu altijd geheim en blijft dus werken als een album openbaar of privé wordt
drop trigger renew_access_key on public.albums;
drop function private.renew_access_key();
