# Albums and random photos on the homepage

Below the portfolio photos, the homepage shows the six newest public albums and then random photos from them. A button under the
introduction jumps to the albums. Without public albums, all of this disappears.

## Albums

Each album is a large tile with its cover, title, number of photos and a "Bekijk album" button. The whole tile is clickable.
There are three tiles in a row. When that does not come out even, the last ones are shown in pairs, so every row is full.

With more than six public albums, a button below the tiles opens `/albums`, a page with all of them, newest first. It
appears and disappears by itself. The random photos still come from all public albums.

To choose the cover, see [cover-photos.md](cover-photos.md).

## Random photos

- Every visit shows up to 18 other photos. Clicking one opens its album.
- They only come from public albums. A photo from a private album never appears. When you make an album private, its photos
  are gone on the next page load.
- The choice is random, so any photo in a public album can show up. To keep one off the homepage, delete it from the
  album or make the album private.
- They are picked from the 1000 newest photos in the public albums.

## Changing the texts

In the dashboard, open **Homepagina** and scroll to **Titels en teksten**. There you can change the buttons and
titles. **Knop naar en titel van de pagina met alle albums** is used for both. Leave the title above the random photos empty to hide it.

## Files

- `components/AlbumPicks.tsx`: the random photos. `COUNT` is how many there are, `LARGE` where the large ones go. More
  photos make the page slower.
- `app/page.tsx`: the homepage. `MAX_ALBUMS` is how many albums it shows.
- `app/albums/page.tsx`: the page with all albums.
- `components/AlbumTiles.tsx`: the tiles on both pages. `albumWidth` decides how many are in a row.
- `lib/public-albums.ts`: loads the public albums with their covers.
- `lib/mosaic.ts`: arranges the random photos on large screens; see [portfolio-photos.md](portfolio-photos.md).
