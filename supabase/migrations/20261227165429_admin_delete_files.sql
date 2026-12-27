-- Beheerders mogen fotobestanden verwijderen, in beide opslagplaatsen.
-- Verwijderen vereist ook leestoegang; voor client-albums bestond die regel al.
-- Kan veilig opnieuw worden uitgevoerd.
begin;

drop policy if exists "Beheerder ziet openbare bestanden" on storage.objects;
create policy "Beheerder ziet openbare bestanden" on storage.objects
    for select to authenticated
    using (bucket_id = 'public-photos' and (select private.is_admin()));

drop policy if exists "Beheerder verwijdert fotobestanden" on storage.objects;
create policy "Beheerder verwijdert fotobestanden" on storage.objects
    for delete to authenticated
    using (bucket_id in ('client-albums', 'public-photos') and (select private.is_admin()));

commit;
