-- Teksten tussen de portfoliofoto's. Ze delen hun volgorde (position) met portfolio_photos.
create table public.portfolio_texts (
    id uuid primary key default gen_random_uuid(),
    title text not null default '' check (char_length(title) <= 100),
    body text not null check (char_length(body) between 1 and 2000),
    position integer, -- leeg = nog niet geordend; die staan vooraan
    created_at timestamptz not null default now()
);
alter table public.portfolio_texts enable row level security;
revoke all on public.portfolio_texts from anon, authenticated;
grant select on public.portfolio_texts to anon, authenticated;
grant insert (title, body), update (title, body, position), delete on public.portfolio_texts to authenticated;

create policy "Iedereen ziet portfolioteksten" on public.portfolio_texts
    for select to anon, authenticated
    using (true);

create policy "Beheerder voegt portfolioteksten toe" on public.portfolio_texts
    for insert to authenticated
    with check ((select private.is_admin()));

create policy "Beheerder wijzigt portfolioteksten" on public.portfolio_texts
    for update to authenticated
    using ((select private.is_admin()))
    with check ((select private.is_admin()));

create policy "Beheerder verwijdert portfolioteksten" on public.portfolio_texts
    for delete to authenticated
    using ((select private.is_admin()));

-- Bewaart de volgorde van foto's en teksten samen, zoals ze in de lijst staan.
drop function public.set_portfolio_order(uuid[]);
create function public.set_portfolio_order(p_ids uuid[])
returns integer
language sql
security invoker
set search_path = ''
as $$
    with wanted as (
        select o.id, o.n from unnest(p_ids) with ordinality as o (id, n)
    ), photos as (
        update public.portfolio_photos p set position = w.n from wanted w where p.id = w.id returning 1
    ), texts as (
        update public.portfolio_texts t set position = w.n from wanted w where t.id = w.id returning 1
    )
    select ((select count(*) from photos) + (select count(*) from texts))::integer;
$$;

revoke all on function public.set_portfolio_order(uuid[]) from public, anon;
grant execute on function public.set_portfolio_order(uuid[]) to authenticated;
