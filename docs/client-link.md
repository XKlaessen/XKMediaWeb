# Copying the client link

Every album has a client link: `https://<your site>/albums/<slug>?key=<access key>`.

| Album | Without the link | With the link |
| --- | --- | --- |
| Private | Cannot be opened | View, download, favourites (if switched on), personal message |
| Public | View and read the introduction | The same extras as a private album |

The "Kopieer klantenlink" button copies that full link, ready to send to the client.

## How to use it

1. Open the admin dashboard on the live website and click an album.
2. Click "Kopieer klantenlink" at the top.
3. "Klantenlink gekopieerd." appears for a few seconds. Paste the link into your message.

If the browser blocks copying, the link appears in a text field, already selected. Copy it with
Ctrl+C (Cmd+C on a Mac). The field stays until you click the button again or leave the page.

The link uses the address of the site you are on. On `localhost` the button still copies, but warns
that the link only works on your own computer. Copy from the live website for clients.

## Expired links

If an album's `expires_at` date has passed, the dashboard shows "Klantenlink verlopen" on its card.
The button still copies the link, but the client cannot open the album with it. An empty
`expires_at` means the link does not expire. The check runs when the album list loads, so reload the
page to see a link that expired while the dashboard was open.

## Setup

No environment variables. The `expires_at` column comes from the migration
`supabase/migrations/20261228165621_covers_order_expiry_favorites.sql`.

## Why the key stays secret

Visitors can only read the title, address, date, introduction and visibility of an album from the database. The key,
personal message, expiry date and client activity are closed off, also for public albums. The database function
`client_album()` returns the client's data only for the right key. The rules are in
`supabase/migrations/20261230090100_album_client_link_public.sql`.

When adding a column to `albums`, visitors cannot read it until it is granted to `anon`. So never use `select('*')` on
visitor pages.

## Files

- `lib/client-album.ts`: checks a client link.

- `components/admin/CopyLinkButton.tsx`: behaviour and markup of the button, messages and text field.
  The optional `className` prop replaces the default classes of the button itself.
- `app/admin/dashboard/page.tsx`: `loadAlbums` works out whether a link has expired; the album cards
  hold the "Klantenlink verlopen" text.
- `app/admin/albums/[id]/page.tsx`: where the button is.

## Limits

- Anyone with the link can open the album, so treat it like a password.
- Making an album public or private does not change the link. **Nieuwe klantenlink maken** does: the old link then stops
  working for everyone, and an old expiry date is removed.
- With an expired or replaced link, a public album still opens, with a line saying that downloading no longer works.
- The localhost warning only recognises `localhost`, `127.0.0.1` and `[::1]`, not a local network
  address or a preview deployment.
