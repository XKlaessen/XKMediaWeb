# Portfolio photos

Photos on the homepage that do not belong to an album. The owner manages them in the dashboard; no push is needed.

## Managing them

In the dashboard, open **Portfoliofoto's**. There you can add, delete and reorder photos. This works the same as in
an album; see [photo-order.md](photo-order.md). New photos come first until you save an order. Changes are public
immediately. Without photos, the section on the homepage disappears.

## Using them on another page

`<PortfolioPhotos />` shows the photos wherever you place it:

```tsx
import PortfolioPhotos from '@/components/PortfolioPhotos';
```

It uses the same grid and full-screen viewer as the albums (`components/PhotoGallery.tsx`), so restyling that
component changes both. To give the portfolio its own look, replace `<PhotoGallery>` in `PortfolioPhotos.tsx`.

For a logo or other images that rarely change, use the `public/` folder instead.

## Files

| File | Contains |
| --- | --- |
| `components/PortfolioPhotos.tsx` | Loads and shows the photos |
| `app/page.tsx` | Where they are placed on the homepage |
| `app/admin/portfolio/page.tsx` | The admin page |
| `lib/portfolio.ts` | The name that replaces an album id in shared code |
| `supabase/migrations/*_portfolio_photos.sql` | Table, access rules and `set_portfolio_order()` |

## Limits

- Visitors get only the smaller versions (up to 2000 pixels), without location or camera data. The originals stay in
  private storage and cannot be downloaded from the site.
- Deleting a photo also deletes its original from storage. Keep your own copy.
- Photos have no title or description of their own.
