-- Een privéalbum is leesbaar voor wie de juiste sleutel meestuurt in de header x-album-key.
-- Kan veilig opnieuw worden uitgevoerd.
begin;

drop policy if exists "Klant ziet album met sleutel" on public.albums;
create policy "Klant ziet album met sleutel" on public.albums
    for select to anon, authenticated
    using (
        access_key::text = (
            select nullif(current_setting('request.headers', true), '')::json ->> 'x-album-key'
        )
    );

drop policy if exists "Klant ziet fotos met sleutel" on public.photos;
create policy "Klant ziet fotos met sleutel" on public.photos
    for select to anon, authenticated
    using (
        exists (
            select 1 from public.albums a
            where a.id = album_id
              and a.access_key::text = (
                  select nullif(current_setting('request.headers', true), '')::json ->> 'x-album-key'
              )
        )
    );

commit;
