# Services and reviews

Two lists the owner manages in the dashboard: services on their own page, and reviews at the bottom of the homepage.

## How the owner uses it

In the dashboard, open **Diensten** or **Reviews**. Both pages work the same way:

- Add an item under "Nieuwe dienst" or "Nieuwe review".
- Change the fields of an existing item and click "Opslaan". Each item is saved separately.
- For a service, tick "Dit is een extra bij een pakket" for something that is only sold with a package, such as video.
- "Verwijderen" asks for confirmation first. A deleted item cannot be restored.
- "Volgorde wijzigen" appears from two items on and works as described in [photo-order.md](photo-order.md).
  A new item comes first until an order is saved.

At the bottom of each page you can change the title of the services page or of the reviews section.

Changes are public on the next page load; no deploy is needed.

**Only publish real reviews, with the client's permission**, including permission for the name you show. The site does
not check this.

## What visitors see

- `/diensten` lists the services. The price is free text and optional.
- The "Diensten" link is in the menu only when there is at least one service. Without services, `/diensten` gives a 404.
- An extra has no button of its own on `/diensten`. In the contact form it appears once a package is chosen.
- Reviews appear below the albums on the homepage. Without reviews the whole section, heading included, is gone.
- Line breaks in the description and the review are kept. Other formatting is not supported.

If loading fails, the menu link and the reviews are left out and the rest of the page still works. `/diensten` itself
then shows a short message instead of a 404. The menu waits at most two seconds for the database.

## Files

| File | Contains |
| --- | --- |
| `app/diensten/page.tsx` | The public page: loading and markup |
| `components/Reviews.tsx` | The reviews on the homepage: loading and markup |
| `components/Navbar.tsx` | The menu, and the check for services |
| `components/admin/TextListManager.tsx` | Both admin pages: behaviour at the top, markup in the `return` parts |
| `app/admin/services/page.tsx`, `app/admin/reviews/page.tsx` | Labels, fields and length limits |
| `components/admin/PhotoOrder.tsx` | Changing the order, shared with photos |
| `supabase/migrations/20261228181037_client_signals_services_reviews.sql` | Tables, access rules and order functions |

`Navbar` and `Reviews` load their own data, so use them only in server components. Every page with the `Navbar` is
rendered per visit.

On narrow screens four links do not fit next to the name, so the menu moves below it.

## Setup

None beyond the migration above. `proxy.ts` sends visitors who are not logged in to the login page for everything under
`/admin`, and the database only accepts changes from the administrator.

## Limits

- Title, price, name and type of shoot: 100 characters each. Service description: 2000. Review: 1000.
- No photos, links or star ratings.
- If two people edit the same item, the last one to save wins.

## Text around the services

In **Tekst onder de titel**, the first paragraph appears above the services. Everything after the first empty line appears
below them, which suits details such as travel costs. The text on the button of each service can be changed there too.
