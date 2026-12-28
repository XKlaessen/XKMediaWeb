# Photo order

The owner can choose the order in which the photos of an album are shown.

## How the owner uses it

1. Open the album in the admin area and click "Volgorde wijzigen" (hidden when the album has fewer than two photos).
2. Move photos:
   - with a mouse: drag a photo onto another one; it takes that photo's place;
   - on touch or with the keyboard: "Naar voren" (one place forward), "Naar achteren" (one place back)
     or "Vooraan" (to the front).
   - anywhere: type another number under the photo and press Enter to move it straight to that place.
   - all at once: "Sorteren op bestandsnaam" puts the photos in order of the last number in their filename, so
     `feest-2.jpg` comes before `feest-10.jpg`. In the portfolio, texts keep their place.
3. Click "Volgorde opslaan". Nothing is written before that. "Annuleren" discards the changes.

If saving fails, an error appears and the new order stays on screen, so it can be saved again.

## How the order works

- The order is stored in `photos.position`. Queries must sort on `position` ascending with nulls first, then
  `created_at` descending.
- A new upload has no position, so it appears first until the order is saved again. Photos uploaded together are in
  order of the number in their filename: `PhotoUpload` starts with the last one, because the newest comes first.
- Only the number is stored (`file_number`), not the filename, because a filename can hold a client's name. Photos
  without a number come last. Photos from before 28 December 2026 were numbered in the order they were uploaded.
- If two photos have the same number, for example after two imports that both start at 1, the newest comes first.
- Saving sends every photo id of the album to the database function `set_photo_order`, which returns the number of
  updated photos. A lower number than was sent counts as a failure. The photos that do still exist have then already
  received their new position.
- After that kind of failure the photo list is reloaded, so that saving again works without the missing photo.
- If photos are added or removed while the panel is open, removed photos drop out and new ones are put first. The
  rest keeps the unsaved order.

## Files

- `components/admin/PhotoOrder.tsx`: behaviour (top half) and markup to restyle (the `return`, plus the two button
  class strings at the top).
- `supabase/migrations/20261228165621_covers_order_expiry_favorites.sql`: the column, index and `set_photo_order`.

Props: `albumId`, `photos` (`id`, `thumb`, `resized`, in the current order), `disabled`, and `onSaved`, which must
reload `photos`. `onSaved` is also called when only some of the photos were updated.

When restyling, keep `aria-disabled` on the move and save buttons: with `disabled`, keyboard users lose their place
when a photo reaches the first or last position.

## Setup

None beyond the migration above.

## Limits

- Dragging uses the browser's own drag and drop, which generally needs a mouse; the buttons work everywhere.
- When moving by hand, one photo moves at a time.
- If two people save an order for the same album, the last one wins.
