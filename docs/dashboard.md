# The dashboard

The start page of the admin area shows the albums. Every setting has one place.

## Albums

- **Nieuw album**: type a title, choose whether it is public, and click "Album aanmaken". The new album opens straight away,
  so you can add photos.
- Each card shows the cover, the number of photos and, for a private album, what the client did last. Click it to open the
  album.
- On the album's page, "Bekijk album" and "Kopieer klantenlink" are at the top, then the photos, the client's favourites,
  the settings, and deleting. While you change the order, the normal photo list is hidden.

## Rest van de site

| Page | What you change there |
| --- | --- |
| Homepagina | Photos, star photos, texts between them, titles, intro and album button, tab title and Google description |
| Over mij | Text and photos of the About page |
| Diensten | The services, and the title and intro of that page |
| Reviews | The reviews, and the title above them |
| Overige teksten | Contact page, menu, buttons, footer, album pages and privacy facts |

## Files

- `app/admin/dashboard/page.tsx`: the start page. `SECTIONS` holds the links to the other pages.
- `app/admin/albums/[id]/page.tsx`: the page of one album.
- `app/admin/files/route.ts`: `?covers` gives the cover of every album, for the administrator only.
- `components/admin/SiteTextSection.tsx`: shows one group from `lib/site-texts.ts` on the page it belongs to. A new group
  must be placed on a page, or added to `GROUPS` in `app/admin/texts/page.tsx`.
