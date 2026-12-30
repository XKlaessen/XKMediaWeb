# Texts above an album, last viewed and "done choosing"

For private albums, and for public albums opened with the client link.

## For the owner

Open an album in the dashboard.

- **Persoonlijk bericht**: only visible with the client link, for example to thank the client.
- **Inleiding voor iedereen**: only for public albums, visible to every visitor. With the client link, the personal
  message comes first and the introduction below it.
- Both texts: up to 2000 characters of plain text. Line breaks are kept. Save an empty field to remove one.
- **Laatst bekeken**: when the album was last opened with the client link, or that it has not been opened yet.
- **Klaar met kiezen**: under **Favorieten van de klant**, when the client last said they were done.

Times are in Belgian time. Reload the page to see new activity. After making a new client link,
both times start empty again.

## For the client

With favourites on, a line above the photos explains the hearts, and the button "Ik ben klaar met kiezen" stands below them.
The client sees how many favourites were passed on and can still change them. Without favourites, they are asked to
choose first.

## The email

If the email settings from [contact-form.md](contact-form.md) are present (`RESEND_API_KEY` and `CONTACT_FROM`), the owner
gets an email at the address in `lib/email.ts` with the album title and the number of favourites. It never contains
the client link or access key.

The signal is saved before the email is sent. If the settings are missing or sending fails, the client still sees that
it worked and the time is in the dashboard. A failed email is not sent again automatically.

## Setup

The columns and database functions come from `supabase/migrations/20261228181037_client_signals_services_reviews.sql`.

## Files

| File | Holds |
| --- | --- |
| `app/albums/[slug]/page.tsx` | Shows the texts and places the client components |
| `components/FinishFavorites.tsx` | The explanation, button and messages: markup to restyle |
| `lib/favorite-saves.ts` | Lets the button wait for favourites that are still being saved |
| `app/albums/[slug]/finish/route.ts` | Checks the request, saves the signal and sends the email |
| `lib/email.ts` | The text of the email |
| `components/RecordView.tsx` | Records a visit; shows nothing |
| `components/admin/AlbumText.tsx` | The form in the dashboard: markup to restyle |
| `components/admin/FavoriteList.tsx` | Shows when the client was done |
| `app/admin/albums/[id]/page.tsx` | Shows the last visit and saves the texts |
| `lib/moment.ts` | Date and time format |

When restyling, keep the `role="status"` elements and the label of the text field.

## Limits

- Only one time per album is stored, not who visited or how often. Visits within a minute of the last one are not recorded.
- A visit counts when the page runs in a browser, so most link previews do not count. Visits by the signed-in owner do not
  count either, but opening the link in a browser where you are not signed in does.
- If the client presses the button again within 10 minutes, the time stays the same and no second email is sent.
- If the client changes favourites after pressing the button, the list in the dashboard changes but there is no new signal.
