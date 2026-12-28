-- Afmetingen van portfoliofoto's, zodat de homepagina elke foto volledig kan tonen
-- zonder dat de pagina verspringt tijdens het laden. De tabel is nog leeg.
alter table public.portfolio_photos
    add column width integer not null check (width > 0),
    add column height integer not null check (height > 0);

grant insert (width, height) on public.portfolio_photos to authenticated;
