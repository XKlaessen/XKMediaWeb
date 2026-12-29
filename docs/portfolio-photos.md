# Portfolio photos

Photos on the homepage that do not belong to an album. The owner manages them in the dashboard; no push is needed.

## Managing them

In the dashboard, open **Homepagina**. There you can add, delete and reorder photos. This works the same as in
an album; see [photo-order.md](photo-order.md). New photos come first until you save an order. Changes are public
immediately. Without photos, the section on the homepage disappears.

## The opening photo

The homepage opens with one photo across the full width, with the title on it. Click **Als opening** under a photo to
choose it. Until you choose one, or when you delete it, the site takes the first landscape photo, a star first.

The opening photo doesn't appear again between the other photos. Use a landscape photo: a phone shows only the middle
part, so the subject should be near the centre. The title covers the bottom left.

The choice is saved as `home_photo` in `site_texts`. `openingPhoto()` in `lib/portfolio.ts` decides which photo it is, for
both the site and the dashboard.

## Preview in the dashboard

The page shows a small version of the portfolio as it looks on a computer. It follows the order and texts while you change
them, before you save. The line above it says whether visitors already see this. Stars, new photos and deleted photos are
saved right away, so the preview shows them after saving.

The preview uses the same layout code as the site (`lib/mosaic.ts`) but has its own markup in
`components/admin/PortfolioPreview.tsx`. When you restyle the photos or texts in `PhotoGallery.tsx`, change it there too.

## Using them on another page

`<PortfolioPhotos />` shows the photos wherever you place it:

```tsx
import PortfolioPhotos from '@/components/PortfolioPhotos';
```

## Text next to the photos

Text blocks sit in the rows between the photos. On the same dashboard page, under **Teksten**, you can add, change and
delete them. The title is optional. A new line in the text is also a new line on the site; other formatting is not
supported.

Under **Volgorde**, photos and texts are in one list, so a text can go anywhere between the photos. A new text comes
first until you save an order. Texts only show on the homepage when there are portfolio photos.

Style them with `textClass` and `renderText` in `components/PhotoGallery.tsx`.

## Star photos and the layout

On the same dashboard page, click **Groot tonen** under a photo to make it a star. It then shows large on the homepage.
Click again to undo it.

On screens from 1024 pixels wide, `lib/mosaic.ts` arranges the photos and texts:

- A star has one to three smaller photos or texts beside it, in a column of the same height. These come right before or
  after it in the saved order. To put something else beside a star, change the order.
- Stars alternate between left and right where the order allows it.
- Everything else fills rows across the full width. Photos are shown whole, never cropped, in the saved order.
- Every row fills the full width, also the last one, whatever the number and shape of the photos. To make that work, a star
  is sometimes placed in a normal row, mostly when there are many stars. Only a single portrait or square photo with
  nothing else on the page stays narrower, in the middle.
- Two stars in a row with nothing between them can end up side by side, at the same size. Leave two or three photos
  between stars for the best result, and use landscape photos: a portrait star is narrower, and a landscape photo beside
  it can end up larger.

The numbers at the top of `lib/mosaic.ts` control the look, such as `STAR_WIDTH` and `ROW_HEIGHT`. The space between
photos is `--gap` in `mosaicClass` and `gap-4 md:gap-6` in `rowsClass`, in `components/PhotoGallery.tsx`.

On smaller screens the rows from `rowsClass` apply, and a landscape star fills the width. `--row` is the height such a row
aims for. Albums and the About page use those rows on every screen.

The size of each photo is stored at upload, so the page does not jump while loading. A photo without a stored size gets a
cropped square tile; the full-screen viewer still shows it whole.

For a logo or other images that rarely change, use the `public/` folder instead.

## Files

| File | Contains |
| --- | --- |
| `lib/load-portfolio.ts` | Loads the photos and texts |
| `components/PortfolioPhotos.tsx` | Shows the photos |
| `components/Opening.tsx` | The opening photo with the title |
| `components/admin/OpeningButton.tsx` | The button that chooses the opening photo |
| `components/admin/PortfolioTexts.tsx` | Adding and changing texts |
| `components/admin/PortfolioPreview.tsx` | The preview in the dashboard |
| `lib/mosaic.ts` | Arranges photos and texts on large screens |
| `components/admin/StarToggle.tsx` | The button that makes a photo a star |
| `app/page.tsx` | Where they are placed on the homepage |
| `app/admin/portfolio/page.tsx` | The admin page |
| `lib/portfolio.ts` | The name that replaces an album id in shared code; the shared order |
| `supabase/migrations/*_portfolio_*.sql` | Tables, access rules, sizes and `set_portfolio_order()` |

## Limits

- Visitors get only the smaller versions (up to 2000 pixels), without location or camera data. The originals stay in
  private storage and cannot be downloaded from the site.
- Deleting a photo also deletes its original from storage. Keep your own copy.
- Photos have no visible title. For search engines and screen readers, see [photo-descriptions.md](photo-descriptions.md).
