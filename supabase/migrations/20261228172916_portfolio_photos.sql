-- Portfoliofoto's: openbaar te bekijken en los van albums.
create table public.portfolio_photos (
    id uuid primary key default gen_random_uuid(),
    storage_key text not null unique
        check (storage_key ~ '^portfolio/[0-9a-f-]{36}\.(jpg|png|webp|avif)$'),
    position integer, -- leeg = nog niet geordend; die foto's staan vooraan
    created_at timestamptz not null default now()
);
alter table public.portfolio_photos enable row level security;
revoke all on public.portfolio_photos from anon, authenticated;
grant select on public.portfolio_photos to anon, authenticated;
grant insert (storage_key), update (position), delete on public.portfolio_photos to authenticated;

create policy "Iedereen ziet portfoliofotos" on public.portfolio_photos
    for select to anon, authenticated
    using (true);

create policy "Beheerder voegt portfoliofotos toe" on public.portfolio_photos
    for insert to authenticated
    with check ((select private.is_admin()));

create policy "Beheerder ordent portfoliofotos" on public.portfolio_photos
    for update to authenticated
    using ((select private.is_admin()))
    with check ((select private.is_admin()));

create policy "Beheerder verwijdert portfoliofotos" on public.portfolio_photos
    for delete to authenticated
    using ((select private.is_admin()));

-- Bewaart de volgorde zoals de foto's in de lijst staan. Draait met de rechten van de aanroeper.
create function public.set_portfolio_order(p_photo_ids uuid[])
returns integer
language sql
security invoker
set search_path = ''
as $$
    with updated as (
        update public.portfolio_photos p
        set position = o.n
        from unnest(p_photo_ids) with ordinality as o (id, n)
        where p.id = o.id
        returning 1
    )
    select count(*)::integer from updated;
$$;

revoke all on function public.set_portfolio_order(uuid[]) from public, anon;
grant execute on function public.set_portfolio_order(uuid[]) to authenticated;
