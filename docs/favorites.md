# Favourites

With the client link, clients can mark photos in an album as favourites. The owner sees which photos they chose.
This is off by default and can be switched on per album.

## Switching it on

On the page of an album, under **Favorieten van de klant**, tick **De klant kan favorieten kiezen**. It saves
immediately; the client sees the hearts after reloading the page.

Switching it off hides the hearts and the filter for the client. Choices already made are kept and stay visible to the
owner. The database refuses changes while the switch is off, so a client who still has the
page open sees a message that saving failed.

## What it does

- With favourites on, each photo has a heart button, in the grid and in the full-screen viewer.
- There is one shared list per album. Everyone with the client link sees and changes the same list.
  Changes by someone else appear after reloading the page.
- "Alleen favorieten" shows only the favourites. The viewer's previous and next buttons then follow that selection.
- The selection is made when the filter is switched on. A photo that is unmarked while filtering stays visible until
  the filter is switched off and on again, so nothing moves under the client's finger and the choice can be undone.
- A click shows immediately and is saved in the background. If saving fails, the heart goes back and a message appears.
- A short line explains the hearts, with a button to tell the owner the choice is finished. See
  [client-signals.md](client-signals.md).
- Without the client link, a public album has no favourite controls.

## For the owner

`FavoriteList` shows the number of favourites, their thumbnails and their photo numbers, and when the client said they
were done choosing.
"Nummers kopiëren" copies the numbers as text, for example `003, 012`.

The numbers match the file names in the whole-album zip (`album-003.jpg`). They follow the album order, so they change
when photos are added, removed or reordered. Do that before the client chooses, or compare the thumbnails instead.

## Setup

The `photo_favorites` table and its access rules come from
`supabase/migrations/20261228165621_covers_order_expiry_favorites.sql`, and the switch
(`albums.favorites_enabled`) from `20261228180559_album_favorites_enabled.sql`.

## Files

| File | Holds |
| --- | --- |
| `app/albums/[slug]/page.tsx` | Loads the favourites on the server, only with the client link |
| `components/PhotoGallery.tsx` | Saving, filter and messages; markup of the grid, filter button and viewer |
| `components/FinishFavorites.tsx` | The explanation and the "done choosing" button |
| `components/FavoriteButton.tsx` | Markup of the heart button; its classes are passed in by `PhotoGallery` |
| `components/admin/FavoriteList.tsx` | The owner's list: markup and the copy button |

When restyling, keep `aria-pressed`, the labels and the `role="status"` elements. Keep the heart button next to the photo
button, not inside it.

`FavoriteList` needs every photo of the album, not only the favourites. `number` counts the photos in album order and skips
photos whose file is missing (`thumb` is null), because those are not in the client's album or zip either.

## Limits

- The list does not record who chose a photo.
- Favourites cannot be changed once the client link has expired or been replaced. The saved choices remain for the owner.
- Deleting a photo also deletes its favourite.
- The client cannot send a note with the selection.
- If the favourites cannot be loaded, the album still works but shows a message and no heart buttons.
