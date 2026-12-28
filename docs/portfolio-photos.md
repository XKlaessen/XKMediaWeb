# Portfolio photos

Photos on the homepage that do not belong to an album. The owner manages them in the dashboard; no push is needed.

## Managing them

In the dashboard, open **Portfoliofoto's en teksten**. There you can add, delete and reorder photos. This works the same as in
an album; see [photo-order.md](photo-order.md). New photos come first until you save an order. Changes are public
immediately. Without photos, the section on the homepage disappears.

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

Style them with `textClass` and `textsAfter` in `components/PhotoGallery.tsx`.

## The grid

Photos are shown whole, never cropped, in rows that fill the width. Photos in a row have the same height, and the saved
order runs from left to right. An incomplete last row keeps its normal size; on phones it fills the width.

The look is set in `rowsClass` in `components/PhotoGallery.tsx`:

- `gap-4 md:gap-6`: the space between photos, on phones and on larger screens.
- `--row`: the height a row aims for. Larger means bigger photos and fewer next to each other.

Albums use the same component and the same rows, so a change here changes both. The size of each photo is stored at
upload, so the page does not jump while loading. A photo without a stored size gets a cropped square tile; the
full-screen viewer still shows it whole.

For a logo or other images that rarely change, use the `public/` folder instead.

## Files

| File | Contains |
| --- | --- |
| `components/PortfolioPhotos.tsx` | Loads and shows the photos |
| `components/admin/PortfolioTexts.tsx` | Adding and changing texts |
| `app/page.tsx` | Where they are placed on the homepage |
| `app/admin/portfolio/page.tsx` | The admin page |
| `lib/portfolio.ts` | The name that replaces an album id in shared code; the shared order |
| `supabase/migrations/*_portfolio_*.sql` | Tables, access rules, sizes and `set_portfolio_order()` |

## Limits

- Visitors get only the smaller versions (up to 2000 pixels), without location or camera data. The originals stay in
  private storage and cannot be downloaded from the site.
- Deleting a photo also deletes its original from storage. Keep your own copy.
- Photos have no visible title. For search engines and screen readers, see [photo-descriptions.md](photo-descriptions.md).
