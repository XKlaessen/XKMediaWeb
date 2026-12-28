-- Kan de klant in dit privéalbum favorieten kiezen? Staat standaard uit.
alter table public.albums add column favorites_enabled boolean not null default false;
