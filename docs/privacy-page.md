# Privacy page

`/privacy` explains in Dutch which personal data the site uses. The text follows what the code does. It is a starting
point, not legal advice, and nobody has checked it for legal completeness.

## Before it goes live

Replace every text in square brackets in `PRIVACY_FACTS`, at the top of `lib/privacy.ts`. While one is empty or still has a
bracket, on the published site:

- the page asks search engines not to index it and is not in the sitemap;
- the footer and contact form do not link to it. Anyone who types `/privacy` can still open it.

With `npm run dev` or `npm run demo` the links do show, so you can check the page.

| Name | Fill in | Where to find it |
| --- | --- | --- |
| `bijgewerkt` | Date of the last change | The day you finish the text |
| `naam` | Legal name of the person or company | Your registration in the [KBO](https://kbopub.economie.fgov.be) |
| `adres` | Address | The same registration |
| `ondernemingsnummer` | Company number | The same registration; write "niet van toepassing" if there is none |
| `mailbox` | Company that hosts contact@xkmedia.be | Where you log in or pay for that mailbox |
| `regioSupabase` | Where the database is | Supabase dashboard, project settings |
| `regioNetlify` | Where the site's server code runs | Netlify project settings, functions region. Pages can also be served from other places |
| `regioResend` | Region that sends the email | Resend dashboard, at your domain |
| `doorgifte` | What protects data outside the EU | The data processing agreements of Supabase, Netlify, Cloudflare, Resend and the mailbox. Look for "Data Privacy Framework" or "standard contractual clauses" |
| `toestemming` | How you ask for and keep permission to publish photos and reviews | Your own way of working, for example your contract or form. Starts a sentence |
| `bewaartijdBerichten` | How long you keep messages | Your decision. Check the mailbox and Resend's own storage of sent email |
| `bewaartijdAlbums` | How long you keep private albums | Your decision or your contract with clients |
| `bewaartijdOpenbaar` | How long public photos and reviews stay | Your decision, for example until permission is withdrawn |
| `bewaartijdLogboeken` | How long the services keep technical logs | Documentation or agreements of Netlify, Supabase, Cloudflare and Resend |

The site deletes nothing by itself. A period you promise here is one you must keep by deleting by hand.

## Also check

- The legal grounds in the text (agreement, legitimate interest, consent) fit how you really work.
- You have a data processing agreement with each service.
- The page says Cloudflare storage is set to the European Union. The code uses the EU address of R2; confirm it in the
  Cloudflare dashboard.
- You use no other services for client data, such as a backup or invoicing program. If you do, add them.
- For certainty, have the text checked by a lawyer or ask the
  [Gegevensbeschermingsautoriteit](https://www.gegevensbeschermingsautoriteit.be).

Change the text when the site changes, for example when you add visitor statistics, embedded videos or another service.

## Files

| File | Holds |
| --- | --- |
| `lib/privacy.ts` | The facts to fill in and the check whether they are complete |
| `app/privacy/page.tsx` | Text and markup of the page |
| `components/Footer.tsx` | Footer with the link |
| `components/ContactForm.tsx` | Link near the submit button; opens a new tab so a typed message is not lost |
