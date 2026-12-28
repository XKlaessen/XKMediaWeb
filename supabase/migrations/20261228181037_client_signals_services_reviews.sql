-- Welkomsttekst, klantsignalen, fotogegevens, diensten en reviews.

alter table public.albums
    add column welcome_text text not null default '' check (char_length(welcome_text) <= 2000),
    add column last_viewed_at timestamptz, -- laatst geopend via de klantenlink
    add column favorites_done_at timestamptz; -- de klant gaf door klaar te zijn met kiezen

-- Afmetingen om foto's volledig te tonen, en een beschrijving voor zoekmachines en schermlezers
alter table public.photos
    add column width integer check (width > 0),
    add column height integer check (height > 0),
    add column description text not null default '' check (char_length(description) <= 200),
    add constraint photos_size_complete check ((width is null) = (height is null));

alter table public.portfolio_photos
    add column description text not null default '' check (char_length(description) <= 200);
grant update (description) on public.portfolio_photos to authenticated;

-- De foto's van voor deze wijziging
update public.photos p set width = s.w, height = s.h
from (values
    ('2ccb42d4-d08b-43d4-ad52-039907ffe55a', 2000, 2000),
    ('461dd005-92a1-4883-b7be-63be3f3b6d0c', 2000, 1333),
    ('6b273a3e-a4aa-4f1d-b08b-f8ddaf3e71bb', 1333, 2000),
    ('a8075244-3025-4340-9ae7-3abcebf402f9', 2000, 1333),
    ('cbbb093f-d8f3-4310-85d8-eb10a6f2eccd', 2000, 1236)
) as s (file, w, h)
where p.storage_key like '%/' || s.file || '.jpg';

-- Klanten mogen albums niet wijzigen. Deze twee functies zetten daarom met hogere rechten precies
-- één tijdstip, en alleen voor het privéalbum waarvan de sleutel is meegestuurd. Ze staan in het
-- schema private, dat niet via de API bereikbaar is; de functies in public geven ze door.
create function private.album_for_key()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
    select a.id from public.albums a
    where a.access_key::text = (nullif(current_setting('request.headers', true), '')::json ->> 'x-album-key')
      and not a.is_public
      and (a.expires_at is null or a.expires_at > now());
$$;

create function private.record_album_view()
returns void
language sql
security definer
set search_path = ''
as $$
    update public.albums set last_viewed_at = now()
    where id = private.album_for_key()
      and (last_viewed_at is null or last_viewed_at < now() - interval '1 minute');
$$;

-- Geeft het aantal favorieten en of er een melding mag uitgaan (hoogstens één per 10 minuten).
-- null = er is niets door te geven.
create function private.finish_favorites()
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_album public.albums;
    v_count integer;
begin
    select * into v_album from public.albums where id = private.album_for_key() and favorites_enabled for update;
    if not found then return null; end if;

    select count(*) into v_count
    from public.photo_favorites f join public.photos p on p.id = f.photo_id
    where p.album_id = v_album.id;
    if v_count = 0 then return null; end if;

    if v_album.favorites_done_at > now() - interval '10 minutes' then
        return json_build_object('count', v_count, 'notify', false);
    end if;
    update public.albums set favorites_done_at = now() where id = v_album.id;
    return json_build_object('count', v_count, 'notify', true);
end;
$$;

revoke all on function private.album_for_key() from public;
revoke all on function private.record_album_view() from public;
revoke all on function private.finish_favorites() from public;
grant usage on schema private to anon;
grant execute on function private.record_album_view() to anon, authenticated;
grant execute on function private.finish_favorites() to anon, authenticated;

create function public.record_album_view() returns void
language sql security invoker set search_path = ''
as $$ select private.record_album_view(); $$;

create function public.finish_favorites() returns json
language sql security invoker set search_path = ''
as $$ select private.finish_favorites(); $$;

revoke all on function public.record_album_view() from public;
revoke all on function public.finish_favorites() from public;
grant execute on function public.record_album_view() to anon, authenticated;
grant execute on function public.finish_favorites() to anon, authenticated;

create table public.services (
    id uuid primary key default gen_random_uuid(),
    title text not null check (char_length(title) between 1 and 100),
    body text not null check (char_length(body) between 1 and 2000),
    price text not null default '' check (char_length(price) <= 100), -- vrije tekst, bv. "vanaf € 150"
    position integer,
    created_at timestamptz not null default now()
);

create table public.reviews (
    id uuid primary key default gen_random_uuid(),
    author text not null check (char_length(author) between 1 and 100),
    detail text not null default '' check (char_length(detail) <= 100), -- bv. het soort shoot
    body text not null check (char_length(body) between 1 and 1000),
    position integer,
    created_at timestamptz not null default now()
);

alter table public.services enable row level security;
alter table public.reviews enable row level security;
revoke all on public.services, public.reviews from anon, authenticated;
grant select on public.services, public.reviews to anon, authenticated;
grant insert (title, body, price), update (title, body, price, position), delete on public.services to authenticated;
grant insert (author, detail, body), update (author, detail, body, position), delete on public.reviews to authenticated;

create policy "Iedereen ziet diensten" on public.services for select to anon, authenticated using (true);
create policy "Beheerder voegt diensten toe" on public.services for insert to authenticated
    with check ((select private.is_admin()));
create policy "Beheerder wijzigt diensten" on public.services for update to authenticated
    using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Beheerder verwijdert diensten" on public.services for delete to authenticated
    using ((select private.is_admin()));

create policy "Iedereen ziet reviews" on public.reviews for select to anon, authenticated using (true);
create policy "Beheerder voegt reviews toe" on public.reviews for insert to authenticated
    with check ((select private.is_admin()));
create policy "Beheerder wijzigt reviews" on public.reviews for update to authenticated
    using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Beheerder verwijdert reviews" on public.reviews for delete to authenticated
    using ((select private.is_admin()));

create function public.set_service_order(p_ids uuid[]) returns integer
language sql security invoker set search_path = ''
as $$
    with updated as (
        update public.services s set position = o.n
        from unnest(p_ids) with ordinality as o (id, n) where s.id = o.id returning 1
    )
    select count(*)::integer from updated;
$$;

create function public.set_review_order(p_ids uuid[]) returns integer
language sql security invoker set search_path = ''
as $$
    with updated as (
        update public.reviews r set position = o.n
        from unnest(p_ids) with ordinality as o (id, n) where r.id = o.id returning 1
    )
    select count(*)::integer from updated;
$$;

revoke all on function public.set_service_order(uuid[]) from public, anon;
revoke all on function public.set_review_order(uuid[]) from public, anon;
grant execute on function public.set_service_order(uuid[]) to authenticated;
grant execute on function public.set_review_order(uuid[]) to authenticated;
