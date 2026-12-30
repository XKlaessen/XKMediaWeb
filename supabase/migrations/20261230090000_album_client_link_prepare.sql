-- Stap 1 van 2, voor de nieuwe versie van de site live gaat. Verandert niets aan wat bezoekers kunnen.

-- Inleiding boven een openbaar album, zichtbaar voor iedereen
alter table public.albums
    add column intro_text text not null default '' check (char_length(intro_text) <= 2000);

-- Wat alleen voor de houder van de klantenlink is. Zonder geldige sleutel is er geen rij.
create function private.client_album()
returns table (id uuid, welcome_text text, favorites_enabled boolean)
language sql
stable
security definer
set search_path = ''
as $$
    select a.id, a.welcome_text, a.favorites_enabled
    from public.albums a
    where a.id = private.album_for_key();
$$;
revoke all on function private.client_album() from public;
grant execute on function private.client_album() to anon, authenticated;

create function public.client_album()
returns table (id uuid, welcome_text text, favorites_enabled boolean)
language sql
stable
set search_path = ''
as $$ select * from private.client_album(); $$;
revoke all on function public.client_album() from public;
grant execute on function public.client_album() to anon, authenticated;
