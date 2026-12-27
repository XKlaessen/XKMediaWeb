-- Bestanden in client-albums zijn alleen leesbaar voor wie de bijbehorende foto mag zien.
-- De regels op photos bepalen dat: beheerder, juiste albumsleutel of openbaar album.
-- photos.image_url bevat voor deze bestanden het pad in de bucket, bv. "bruiloft/foto1.jpg".
-- Kan veilig opnieuw worden uitgevoerd.
begin;

-- Oude regel: elke ingelogde gebruiker kon alle klantfoto's lezen
drop policy if exists "Client access 1c9j2g6_0" on storage.objects;

drop policy if exists "Beheerder ziet klantbestanden" on storage.objects;
create policy "Beheerder ziet klantbestanden" on storage.objects
    for select to authenticated
    using (bucket_id = 'client-albums' and (select private.is_admin()));

drop policy if exists "Bestand volgt toegang tot foto" on storage.objects;
create policy "Bestand volgt toegang tot foto" on storage.objects
    for select to anon, authenticated
    using (
        bucket_id = 'client-albums'
        and exists (select 1 from public.photos p where p.image_url = objects.name)
    );

commit;
