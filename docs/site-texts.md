# Editing the site's texts and the About page

## Texts

Each text is on the dashboard page it belongs to: **Homepagina**, **Over mij**, **Diensten** or **Reviews**. All others
are under **Overige teksten**; see [dashboard.md](dashboard.md). Each block has its own **Opslaan** button. Changes show on the next
page visit; no deploy is needed.

You can change the titles and introductions of the homepage, About, services and contact pages, the menu, two buttons,
the footer, the small texts on album pages, the descriptions for Google, and the facts on the privacy page.

- Plain text only. A new line stays a new line; on the About page an empty line starts a new paragraph.
- Fields that may be empty hide that text. Other fields must be filled in.
- Changing "Over mij" in the menu does not change the title of the page: those are two fields. Addresses such as `/over`
  stay the same.
- **Instagram**, under **Menu, knoppen en voettekst**, takes a username or a link to a profile. It then shows in the
  footer and on the contact page. Empty, or anything that is not an Instagram profile, shows nothing.
- A new description or tab title can take days to appear in Google.

Not editable here: the name in the header, form labels and messages, the text of the privacy page around the facts, and
the address that receives contact messages (`lib/email.ts`).

## Photos on the About page

Open **Over mij** in the dashboard to change its text and to add, describe, order and delete photos. They are public and
appear below the text, whole and in rows. Without photos the page shows only the text.

## Files

| File | Holds |
| --- | --- |
| `lib/site-texts.ts` | Every editable text with its label, limit and default. Add new ones here |
| `lib/load-site-texts.ts` | Loads the texts once per visit; uses the defaults if that fails |
| `lib/instagram.ts` | Turns the Instagram field into a safe link |
| `components/admin/SiteTextForm.tsx` | A block with fields in the dashboard |
| `components/admin/SitePhotoList.tsx` | Photo list, shared by the portfolio and About |
| `app/over/page.tsx` | Markup of the About page |
| `supabase/migrations/20261228192139_site_texts_about_photos_contact_limit.sql` | Tables and access rules |
