# Album cover photos

Each public album on the homepage shows a cover photo behind its title.

## How it works

- If you chose a cover, that photo is used. Otherwise the album's first photo is used.
- An album without photos shows the plain dark tile. If the covers cannot be loaded, all tiles do;
  the reason is written to the server log.
- Only public albums appear on the homepage, so a cover chosen in a private album shows once the album is public.

## Choosing a cover

On the album's admin page, press **Omslagfoto** under a photo. The button turns white for the chosen cover.

- Press it under another photo to switch. An album has at most one chosen cover.
- Press it again on the current cover to go back to automatic (the first photo).
- While the choice is automatic, no button is white.

The homepage loads its data on every visit, so a change shows after a refresh.

## Setup

The database migration `supabase/migrations/20261228165621_covers_order_expiry_favorites.sql` must be applied.
There are no extra settings beyond the existing Supabase and R2 ones.

## Files

| File | Contains |
| --- | --- |
| `app/page.tsx` | `albumCovers()` loads the covers; the tile markup to restyle is inside `<Link>` |
| `components/admin/CoverButton.tsx` | The button: saving and its styling |
| Migration above | `public_album_covers()` picks the covers; `set_album_cover()` saves a choice |

## When restyling

- The dark layer over the photo keeps the white title readable. At its lightest (60%, on hover) the contrast over
  a pure white photo is about 4.7:1; WCAG AA needs 4.5:1. Do not make it lighter without another way to protect the title.
- The cover has an empty `alt` on purpose: the title already names the link.
- Keep `aria-pressed` on the button; it tells screen readers which photo is the cover.

## Limits

- The cover is cropped to a square around its centre; you cannot choose the crop.
- The cover uses the small version of the photo made at upload. Older photos still in Supabase are resized by the site.
