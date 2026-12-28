-- Omslagfoto, fotovolgorde, verloopdatum en favorieten.

-- Omslagfoto en volgorde. Bewust geen kolom met een verwijzing op albums: een tweede relatie
-- tussen albums en photos maakt opvragingen als albums(photos(count)) dubbelzinnig.
alter table public.photos
    add column is_cover boolean not null default false,
    add column position integer; -- leeg = nog niet geordend; die foto's staan vooraan

create unique index photos_one_cover_per_album on public.photos (album_id) where is_cover;
create index photos_album_order on public.photos (album_id, position nulls first, created_at desc);

-- Na dit moment werkt de klantenlink niet meer. Leeg = verloopt niet.
alter table public.albums add column expires_at timestamptz;

alter policy "Klant ziet album met sleutel" on public.albums
    using (
        access_key::text = (
            select nullif(current_setting('request.headers', true), '')::json ->> 'x-album-key'
        )
        and (expires_at is null or expires_at > now())
    );

alter policy "Klant ziet fotos met sleutel" on public.photos
    using (
        exists (
            select 1 from public.albums a
            where a.id = album_id
              and a.access_key::text = (
                  select nullif(current_setting('request.headers', true), '')::json ->> 'x-album-key'
              )
              and (a.expires_at is null or a.expires_at > now())
        )
    );

-- Favorieten van de klant: één gedeelde lijst per privéalbum
create table public.photo_favorites (
    photo_id uuid primary key references public.photos (id) on delete cascade,
    created_at timestamptz not null default now()
);
alter table public.photo_favorites enable row level security;
revoke all on public.photo_favorites from anon, authenticated;
grant select, insert (photo_id), delete on public.photo_favorites to anon, authenticated;

create policy "Beheerder beheert favorieten" on public.photo_favorites
    for all to authenticated
    using ((select private.is_admin()))
    with check ((select private.is_admin()));

create policy "Klant beheert favorieten met sleutel" on public.photo_favorites
    for all to anon, authenticated
    using (
        exists (
            select 1
            from public.photos p
            join public.albums a on a.id = p.album_id
            where p.id = photo_favorites.photo_id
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
              and not a.is_public
              and a.access_key::text = (
                  select nullif(current_setting('request.headers', true), '')::json ->> 'x-album-key'
              )
              and (a.expires_at is null or a.expires_at > now())
        )
    );

-- De functies hieronder draaien met de rechten van de aanroeper, dus de regels op photos gelden.

-- Kiest de omslagfoto van een album; null = automatisch de eerste foto
create function public.set_album_cover(p_album_id uuid, p_photo_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
    update public.photos set is_cover = false where album_id = p_album_id and is_cover;
    if p_photo_id is not null then
        update public.photos set is_cover = true where id = p_photo_id and album_id = p_album_id;
        if not found then
            raise exception 'foto niet gevonden of geen toegang';
        end if;
    end if;
end;
$$;

-- Bewaart de volgorde van de foto's zoals ze in de lijst staan
create function public.set_photo_order(p_album_id uuid, p_photo_ids uuid[])
returns integer
language sql
security invoker
set search_path = ''
as $$
    with updated as (
        update public.photos p
        set position = o.n
        from unnest(p_photo_ids) with ordinality as o (id, n)
        where p.id = o.id and p.album_id = p_album_id
        returning 1
    )
    select count(*)::integer from updated;
$$;

-- Eén omslagfoto per openbaar album: de gekozen foto, of anders de eerste
create function public.public_album_covers()
returns table (album_id uuid, id uuid, image_url text, storage_key text)
language sql
stable
security invoker
set search_path = ''
as $$
    select distinct on (p.album_id) p.album_id, p.id, p.image_url, p.storage_key
    from public.photos p
    join public.albums a on a.id = p.album_id
    where a.is_public
    order by p.album_id, p.is_cover desc, p.position nulls first, p.created_at desc;
$$;

revoke all on function public.set_album_cover(uuid, uuid) from public, anon;
revoke all on function public.set_photo_order(uuid, uuid[]) from public, anon;
grant execute on function public.set_album_cover(uuid, uuid) to authenticated;
grant execute on function public.set_photo_order(uuid, uuid[]) to authenticated;
revoke all on function public.public_album_covers() from public;
grant execute on function public.public_album_covers() to anon, authenticated;
