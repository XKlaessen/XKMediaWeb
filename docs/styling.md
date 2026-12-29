# Styling

All colours, fonts and corners are at the top of `app/globals.css`. A change there applies to every page.

| What | Where in `app/globals.css` |
|---|---|
| Colours of the gradient | `--c1` (orange) to `--c5` (blue) |
| Button colour when you point at it | `--gradient-button`, darker so white text stays readable |
| Red and blue light at the top | `--light-left`, `--light-middle`, `--light-right`; the last number is the strength |
| Background, panels and borders | `--color-neutral-950`, `-900` and `-800` (the dashboard uses these too) |
| Title font | `--font-title`, `--title-weight`, `--title-case`, `--title-width` |
| Corners of photos, panels and buttons | `--corner` |

A different font has to be loaded in `app/layout.tsx` first.

## Classes

- `site`: on the outer `div` of every visitor page. Adds the light and the title style. The dashboard doesn't have it,
  so it stays plain.
- `btn`: the white button.
- `section-title`: line in the logo colours under a title.
- `frame`: the corners from the logo, on an element with `relative`. With `frame-hover` they only show when you point
  at the element.
- `title-font`: the title font for something that isn't a heading, such as a price.

The preview in the dashboard (`components/admin/PortfolioPreview.tsx`) imitates the homepage. Change it along with
`components/PhotoGallery.tsx`.

## Logo

- `logo/`: files to use elsewhere, in white, black and colour, as SVG and transparent PNG.
- `components/Logo.tsx`: the logo on the site. Follows `--c1` to `--c5`.
- `app/icon.svg`, `app/favicon.ico` and `app/apple-icon.png`: the icon in the browser tab and on a phone. These don't
  follow the colours automatically.

## Services

Services are shown three per row. Whatever is left over fills the last row.
