# Google basics

Helps search engines find the public pages and keeps the rest out of the results.

## What it does

- `https://xkmedia.be/sitemap.xml` lists the home page, Over, Contact and every public album. `/diensten` is listed once
  there is at least one service, and `/privacy` once [privacy-page.md](privacy-page.md) is completely filled in.
- The list is made at each request without a login or client key. A private album is never in it, and an album that
  becomes private disappears immediately. If the database cannot be reached, the fixed pages remain.
- `https://xkmedia.be/robots.txt` points to the sitemap and asks crawlers to stay out of `/admin` and `/auth`.
- Over, Contact and Privacy have their own description and an official address (canonical) on `https://xkmedia.be`, because
  the Netlify address shows the same pages. Public albums already had the official address.

## Private albums

Private album pages carry `noindex`: a request not to show them in search results. They are deliberately not in
`robots.txt`. That file is public, and a search engine that may not open a page cannot read its `noindex` either.
The admin pages also have `noindex`, as a second layer; the login is what protects them.

A blocked address can still appear in Google without a description if another site links to it. The site itself has no
public link to the admin pages.

## Using it

Nothing to switch on. After publishing:

1. Open both addresses above and check the list.
2. Add `xkmedia.be` in [Google Search Console](https://search.google.com/search-console) and prove that the domain is yours.
3. Submit `https://xkmedia.be/sitemap.xml` under **Sitemaps**.

Google decides itself whether and when it shows a page.

## Files

| File | Holds |
| --- | --- |
| `app/sitemap.ts` | Pages in the sitemap; add a new public page to `paths` |
| `app/robots.ts` | Rules for crawlers |
| `app/admin/layout.tsx` | `noindex` for all admin pages |
| `metadata` in each `page.tsx` | Title, description and official address |

There is no markup to restyle.

## Limits

- The site address is written in `app/layout.tsx`, `app/sitemap.ts` and `app/robots.ts`. Change all three for a new domain.
- There is no "last changed" date, because the site does not record when an album or page changed.
- The database returns a limited number of rows at once (1000 by default at Supabase), so more public albums than that would not all be listed.
