-- Teksten van de site die in het dashboard te wijzigen zijn. Staat een tekst hier niet, dan geldt
-- de standaardtekst uit lib/site-texts.ts.
create table public.site_texts (
    key text primary key check (key ~ '^[a-z_]{1,50}$'),
    value text not null check (char_length(value) <= 5000)
);
alter table public.site_texts enable row level security;
revoke all on public.site_texts from anon, authenticated;
grant select on public.site_texts to anon, authenticated;
grant insert (key, value), update (key, value) on public.site_texts to authenticated;

create policy "Iedereen ziet teksten van de site" on public.site_texts
    for select to anon, authenticated using (true);
create policy "Beheerder voegt teksten van de site toe" on public.site_texts
    for insert to authenticated with check ((select private.is_admin()));
create policy "Beheerder wijzigt teksten van de site" on public.site_texts
    for update to authenticated
    using ((select private.is_admin())) with check ((select private.is_admin()));

-- Foto's op de pagina Over mij, op dezelfde manier als portfolio_photos
create table public.about_photos (
    id uuid primary key default gen_random_uuid(),
    storage_key text not null unique
        check (storage_key ~ '^about/[0-9a-f-]{36}\.(jpg|png|webp|avif)$'),
    width integer not null check (width > 0),
    height integer not null check (height > 0),
    description text not null default '' check (char_length(description) <= 200),
    position integer, -- leeg = nog niet geordend; die foto's staan vooraan
    created_at timestamptz not null default now()
);
alter table public.about_photos enable row level security;
revoke all on public.about_photos from anon, authenticated;
grant select on public.about_photos to anon, authenticated;
grant insert (storage_key, width, height), update (position, description), delete
    on public.about_photos to authenticated;

create policy "Iedereen ziet fotos van over mij" on public.about_photos
    for select to anon, authenticated using (true);
create policy "Beheerder voegt fotos van over mij toe" on public.about_photos
    for insert to authenticated with check ((select private.is_admin()));
create policy "Beheerder wijzigt fotos van over mij" on public.about_photos
    for update to authenticated
    using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Beheerder verwijdert fotos van over mij" on public.about_photos
    for delete to authenticated using ((select private.is_admin()));

create function public.set_about_order(p_ids uuid[]) returns integer
language sql security invoker set search_path = ''
as $$
    with updated as (
        update public.about_photos p set position = o.n
        from unnest(p_ids) with ordinality as o (id, n) where p.id = o.id returning 1
    )
    select count(*)::integer from updated;
$$;
revoke all on function public.set_about_order(uuid[]) from public, anon;
grant execute on function public.set_about_order(uuid[]) to authenticated;

-- Rem op het contactformulier: hoogstens 20 berichten per uur en 60 per 24 uur, voor alle bezoekers
-- samen. Er wordt alleen geteld, niets over de afzender bewaard. De grens per bezoeker staat in
-- netlify/edge-functions/contact-limit.ts.
create table private.contact_counts (
    hour timestamptz primary key,
    messages integer not null
);
alter table private.contact_counts enable row level security;
revoke all on private.contact_counts from public, anon, authenticated;

create function private.allow_contact_message() returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
    v_hour timestamptz := date_trunc('hour', now());
begin
    perform pg_advisory_xact_lock(hashtext('allow_contact_message'));
    delete from private.contact_counts where hour <= now() - interval '24 hours';
    if (select coalesce(sum(messages), 0) from private.contact_counts) >= 60
        or (select coalesce(sum(messages), 0) from private.contact_counts where hour = v_hour) >= 20 then
        return false;
    end if;
    insert into private.contact_counts (hour, messages) values (v_hour, 1)
    on conflict (hour) do update set messages = private.contact_counts.messages + 1;
    return true;
end;
$$;
revoke all on function private.allow_contact_message() from public;
grant execute on function private.allow_contact_message() to anon, authenticated;

create function public.allow_contact_message() returns boolean
language sql security invoker set search_path = ''
as $$ select private.allow_contact_message(); $$;
revoke all on function public.allow_contact_message() from public;
grant execute on function public.allow_contact_message() to anon, authenticated;
