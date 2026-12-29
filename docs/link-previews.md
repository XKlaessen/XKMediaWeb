# Link previews

When someone shares a link on WhatsApp, Facebook, LinkedIn, X and similar apps, the app can show a title,
description and photo.

| Shared link | Title | Photo |
| --- | --- | --- |
| Home, Over, Contact and other general pages | That page's own title | Cover of the newest public album that has a usable cover; without one, the first portfolio photo |
| Public album | Album title | Cover of that album |
| Private album, correct link | Album title only | Never |
| Unknown album, wrong or expired key | Generic site title | Never |

A public album's description names the album and its number of photos. Other pages use their own description; most can be
changed in the dashboard as **Omschrijving voor Google**. A private album only gets the general line from `app/layout.tsx`. Private albums also ask search engines not to index them.
Anyone who can read a private link in a chat can also open the album, so the link itself remains the secret.

## Using it

There is nothing to switch on. The photo is the cover chosen for the album, or its first photo if none was chosen.
The portfolio photo is the first one in the order set in the dashboard. If there is no usable album cover or portfolio photo,
the preview has no photo.
It uses the existing Supabase and R2 settings.

## Checking it

Apps can only read the live site, not localhost. After publishing:

1. Open `https://xkmedia.be/preview` and `https://xkmedia.be/albums/<slug>/preview`. You should see a photo.
   For a private album the second address must give a 404.
2. Paste the page link in the [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/) and, for LinkedIn,
   the [Post Inspector](https://www.linkedin.com/post-inspector/). "Scrape Again" at Facebook fetches a fresh copy.
3. For WhatsApp, type the link in a chat with yourself and wait for the preview before sending.
   If an old preview stays, try the link with `?test=1` added.

Do not paste private album links into these tools: the link contains the key.

## Timing

- The site and browsers may keep a preview photo for 10 minutes. After an album becomes private or is deleted, its cover
  changes, or a portfolio photo is removed or moved, the old photo can still be served for that long. Change `CACHE_SECONDS` in
  `lib/album-metadata.ts` to adjust it.
- Apps keep their own copies, often much longer, and messages already sent keep their preview. The site cannot recall those.

## Limits

- Only photos uploaded to R2 have the small version (JPG, at most 1200 pixels) used here. If the cover is an older photo,
  there is no preview photo; choose a newer cover or upload the photo again.
- WhatsApp asks for images under 600 KB, and some guides say 300 KB. Files are not checked for this. If one album shows no
  photo in WhatsApp while its preview address works, try a different cover.
- Each app crops the photo its own way.
- Test versions of the site also point to photos on `https://xkmedia.be`, which is set in `app/layout.tsx`.

## Why the site sends the photo itself

A redirect to storage would save bandwidth, but apps do not document whether they follow one, and storage links expire.
The files are small and cached for 10 minutes. They do count toward Netlify's bandwidth.

## Protection against overuse

Each photo that Netlify sends costs credits. An address with something after `?` is redirected to the plain address, so
it cannot be used to fetch the photo again and again. `netlify/edge-functions/preview-limit.ts` also stops an IP address
after 30 requests in 3 minutes. This slows abuse down but does not rule it out. Netlify's free plan allows two such
limits per project, and the contact form uses the other one.

## Files

- `app/layout.tsx`: site address, title, description and default preview.
- `lib/album-metadata.ts`: album title and photo rules, cover choice, portfolio fallback and caching.
- `app/preview/route.ts` and `app/albums/[slug]/preview/route.ts`: the fixed photo addresses.
- `app/albums/[slug]/page.tsx`: calls `albumMetadata` from its `generateMetadata`.

There is no markup to restyle; the apps decide how a preview looks.
