-- Blikvangers: portfoliofoto's die op de homepagina groot staan. De bestaande regel voor wijzigen
-- (alleen de beheerder) geldt ook hiervoor.
alter table public.portfolio_photos add column featured boolean not null default false;
grant update (featured) on public.portfolio_photos to authenticated;
