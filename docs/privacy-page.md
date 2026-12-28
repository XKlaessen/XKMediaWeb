# Privacy page

`/privacy` explains in Dutch which personal data the site uses. The text follows what the code does. It is a starting
point, not legal advice, and nobody has checked it for legal completeness.

## Before it goes live

In the dashboard, open **Overige teksten** and fill in the block **Gegevens op de privacypagina**. What you save there
is public straight away. While a required field is empty, on the published site:

- the page asks search engines not to index it and is not in the sitemap;
- the footer and contact form do not link to it. Anyone who types `/privacy` can still open it.

Two fields can stay empty. Without a company number, the page leaves that line out. Resend is only required, and only
mentioned, once the site can send email (see [contact-form.md](contact-form.md)). When you set up Resend, fill in its
region right away: until then the links disappear.

With `npm run dev` or `npm run demo` the links do show, so you can check the page.

| Name | Fill in | Where to find it |
| --- | --- | --- |
| Datum van de laatste wijziging | Date of the last change | The day you finish the text |
| Naam of bedrijfsnaam | Legal name of the person or company | Your registration in the [KBO](https://kbopub.economie.fgov.be) |
| Adres | Address | The same registration |
| Ondernemingsnummer | Company number | The same registration. Leave it empty while there is none, and add it as soon as you have one |
| Aanbieder van de mailbox | Company that hosts contact@xkmedia.be | Where you log in or pay for that mailbox |
| Regio van Supabase | Where the database is | Supabase dashboard, project settings. The current project is in Frankfurt (eu-central-1) |
| Regio van Netlify | Where the site's server code runs | Netlify project settings, functions region. Pages can also be served from other places |
| Regio van Resend | Region that sends the email | Resend dashboard, at your domain |
| Afspraken over doorgifte | What protects data outside the EU | The data processing agreements of Supabase, Netlify, Cloudflare, Resend and the mailbox. Look for "Data Privacy Framework" or "standard contractual clauses" |
| Hoe je toestemming vraagt | How you ask for and keep permission to publish photos and reviews | Your own way of working, for example your contract or form. Starts a sentence |
| Bewaartijd van berichten | How long you keep messages | Your decision. Check the mailbox and Resend's own storage of sent email |
| Bewaartijd van privéalbums | How long you keep private albums | Your decision or your contract with clients |
| Bewaartijd van openbare foto's en reviews | How long public photos and reviews stay | Your decision, for example until permission is withdrawn |
| Bewaartijd van technische logboeken | How long the services keep technical logs | Documentation or agreements of Netlify, Supabase, Cloudflare and Resend |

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
| `lib/site-texts.ts` | The fields for the facts |
| `lib/privacy.ts` | The check whether they are complete |
| `app/privacy/page.tsx` | Text and markup of the page |
| `components/Footer.tsx` | Footer with the link |
| `components/ContactForm.tsx` | Link near the submit button; opens a new tab so a typed message is not lost |
