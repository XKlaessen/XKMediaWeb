# Expiry date for a client link

A private album can have a last day for its client link. After that day the link stops
working. Without a date, the link never expires.

## Using it

In the admin area, on the page of a private album:

- Pick a last day, or use **30, 60 or 90 dagen** to fill in a date counted from today.
  These buttons only fill in the field.
- Press **Datum opslaan** to save. Past days are refused; today is allowed.
- Press **Datum verwijderen** to let the link work without an end date again.

The text above the field shows the saved state: no expiry, the last day it works, or that
it has expired and what its last day was. To reopen an expired album, save a later date or
remove the date. The same client link then works again.

## What happens after the last day

- The link works through the end of the chosen day in Belgian time (Europe/Brussels),
  whatever time zone the owner's or client's computer uses. Daylight saving is included.
- The database then refuses the key for the album page, its photos, new downloads and
  favourites. The client sees the normal "not found" page.
- The owner still sees and manages the album in the admin area. The client link itself
  is refused for the owner too.
- Public albums ignore the date. Making an album private again removes an old date, because it then gets a new
  client link.

## Limits

- Photo links already open in someone's browser can keep working for up to 2 hours
  after expiry. A photo already on screen does not disappear.
- A download link created just before expiry works for up to 5 minutes.
- Files the client already downloaded stay with the client.
- Expiry deletes nothing: the album, photos, files and favourites all stay stored.
- The client is not warned or emailed about the date.
- Photos in the old public storage remain reachable by their direct address.

## Setup

The column `albums.expires_at` and its access rules come from
`supabase/migrations/20261228165621_covers_order_expiry_favorites.sql`. No other setup.

The column holds the exact moment the link stops: midnight at the start of the day after the
last day. For example, a last day of 15 January 2027 is stored as `2027-01-15 23:00 UTC`.

## Files

- `components/admin/ExpirySetting.tsx`: the field, buttons and texts. Restyle this one.
- `lib/expiry.ts`: converts between Belgian days and the stored moment. No markup.
- The migration above: the rules that actually block the link.
