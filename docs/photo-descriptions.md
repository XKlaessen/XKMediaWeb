# Photo descriptions

A short text per photo that says what is in it. It is the alt text of the photo: search engines read it, and screen
readers read it aloud. It does not appear as visible text on the site.

## How the owner uses it

1. Open an album in the admin area, or **Portfoliofoto's en teksten**.
2. Type a description under the photo (at most 200 characters) and click "Opslaan" or press Enter.

"Beschrijving opgeslagen." or an error appears under the field. After an error the text stays in the field, so it can be
saved again. Unsaved text also stays when the list reloads, for example after an upload, but not when you leave the page.

Descriptions are optional and are never filled in automatically. Clear the field and save to remove one.

## Where it is used

- In the overview: as the alt text of the photo, and at the end of the button name that screen readers announce.
- In the full-screen viewer: as the alt text.
- Without a description, the overview photo has an empty alt text (the button still gives the number of the photo) and
  the viewer uses the title and the number, as before.

## Who can see it

- Portfolio and public albums: everyone, including search engines.
- Private albums: only clients with a working link, and the owner. If you make the album public, its descriptions
  become public too.

## Files

| File | Contains |
| --- | --- |
| `components/admin/PhotoDescription.tsx` | The field: saving, messages and markup to restyle |
| `components/PhotoGallery.tsx` | Where the description ends up on the site |
| `lib/photo-links.ts` | Passes on the description and the shape of each photo |
| `supabase/migrations/*_client_signals_services_reviews.sql` | The `description` columns and their maximum length |

`PhotoDescription` takes `table` (`photos` or `portfolio_photos`), `photoId`, `number` (its place in the list) and
`description`. In a list, use the photo id as `key` on the list item; otherwise unsaved text can end up at another photo.

## Setup

None beyond the migration above.

## Limits

- Plain text on one line, in one language.
- Each description is saved separately; there is no button to save them all.
- If a description is changed in another tab, reload the page to see it.
- Cover photos on the homepage and link previews do not use it.
