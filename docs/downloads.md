# Downloading photos

Downloading only works with an album's [client link](client-link.md), for private and public albums. Clients get the files exactly as they were uploaded, so upload the size the client
should receive.

## What a client can do

- **Download hele album**: all photos in one zip file.
- **Foto's selecteren**: click photos, then **Download** in the bar at the bottom. **Alles** selects every photo on
  screen. With **Alleen favorieten** switched on, that is only the favourites, so a client can download just those.
- **Download origineel** in the full-screen viewer: one photo.

One selected photo is downloaded as a photo, more than one as a zip file. Files are named after the album and the number
of the photo in it. Changing the selection during a download doesn't affect that download.

## How it works

The browser fetches the photos from Cloudflare one by one and makes the zip itself, so it barely uses Netlify. The whole zip
has to fit in the memory of the device: for large albums, a computer is safer than a phone.

`/albums/[slug]/download` checks the client key for every photo and redirects to a temporary link. Without a
valid key it answers "not found", also for public albums.

| File | Contains |
| --- | --- |
| `lib/use-zip-download.ts` | Fetching photos and making the zip |
| `components/AlbumDownload.tsx` | The button for the whole album |
| `components/SelectionBar.tsx` | The bar while selecting |
| `components/PhotoGallery.tsx` | Selecting photos in the album |
| `app/albums/[slug]/download/route.ts` | The check and the redirect |
