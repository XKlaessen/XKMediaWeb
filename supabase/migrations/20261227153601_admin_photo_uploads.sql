-- Alleen beheerders mogen bestanden uploaden naar client-albums.
-- Kan veilig opnieuw worden uitgevoerd.
begin;

drop policy if exists "Beheerder uploadt klantbestanden" on storage.objects;
create policy "Beheerder uploadt klantbestanden" on storage.objects
    for insert to authenticated
    with check (bucket_id = 'client-albums' and (select private.is_admin()));

commit;
