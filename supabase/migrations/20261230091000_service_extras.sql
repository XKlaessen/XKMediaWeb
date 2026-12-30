-- Een extra, zoals video, kan een bezoeker alleen samen met een pakket kiezen. Uitvoeren voor de nieuwe versie live gaat.
alter table public.services add column is_extra boolean not null default false;
