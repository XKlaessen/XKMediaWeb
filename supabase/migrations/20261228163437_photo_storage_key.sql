-- Foto's in de externe opslag (Cloudflare R2). De sleutel is <album>/<foto>.<extensie>;
-- het origineel en de kleinere versies worden daaruit afgeleid.
alter table public.photos
    add column storage_key text unique
    constraint photos_storage_key_format
    check (storage_key ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp|avif)$');

-- Laat de server controleren of de ingelogde gebruiker beheerder is
create function public.is_admin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
    select private.is_admin();
$$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
