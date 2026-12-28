-- Het laatste getal in de bestandsnaam, om foto's op te sorteren. Leeg = geen getal in de naam.
-- De naam zelf wordt niet bewaard: daar kan de naam van een klant in staan.
alter table public.photos add column file_number bigint check (file_number >= 0);
alter table public.portfolio_photos add column file_number bigint check (file_number >= 0);
alter table public.about_photos add column file_number bigint check (file_number >= 0);
grant insert (file_number) on public.portfolio_photos to authenticated;
grant insert (file_number) on public.about_photos to authenticated;

-- Van de bestaande foto's is de naam niet bekend. Ze zijn wel op volgorde toegevoegd, dus tellen we ze
-- per album vanaf 1.
update public.photos p set file_number = o.n
from (select id, row_number() over (partition by album_id order by created_at, id) as n from public.photos) o
where p.id = o.id;
