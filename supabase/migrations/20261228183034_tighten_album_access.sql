-- Aanscherpingen na de beveiligingscontrole.

-- Staan favorieten uit, dan kan de klant ze ook buiten de pagina om niet wijzigen
alter policy "Klant beheert favorieten met sleutel" on public.photo_favorites
    using (
        exists (
            select 1
            from public.photos p
            join public.albums a on a.id = p.album_id
            where p.id = photo_favorites.photo_id
              and a.favorites_enabled
              and not a.is_public
              and a.access_key::text = (
                  select nullif(current_setting('request.headers', true), '')::json ->> 'x-album-key'
              )
              and (a.expires_at is null or a.expires_at > now())
        )
    )
    with check (
        exists (
            select 1
            from public.photos p
            join public.albums a on a.id = p.album_id
            where p.id = photo_favorites.photo_id
              and a.favorites_enabled
              and not a.is_public
              and a.access_key::text = (
                  select nullif(current_setting('request.headers', true), '')::json ->> 'x-album-key'
              )
              and (a.expires_at is null or a.expires_at > now())
        )
    );

-- De sleutel van een openbaar album is voor iedereen leesbaar. Wordt het privé, dan komt er dus
-- altijd een nieuwe, ook als dat buiten het dashboard om gebeurt.
create function private.renew_access_key()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    new.access_key := gen_random_uuid();
    return new;
end;
$$;
revoke all on function private.renew_access_key() from public;

create trigger renew_access_key
    before update on public.albums
    for each row
    when (old.is_public and not new.is_public and new.access_key = old.access_key)
    execute function private.renew_access_key();

-- Bezoekers hoeven alleen te lezen. De regels (RLS) hielden wijzigingen al tegen; dit is een tweede slot.
revoke insert, update, delete, truncate, references, trigger on public.albums, public.photos from anon;
revoke truncate, references, trigger on public.albums, public.photos from authenticated;
