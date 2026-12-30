# Contact form

The form on `/contact` works in one of two ways. The server checks the settings on every visit.

- **Settings missing:** the form opens the visitor's own mail app with the message filled in, as before.
- **Settings present:** the form also asks for an email address and the website sends the message itself, as plain
  text, to `contact@xkmedia.be`. Press Reply in your mail app to answer the visitor. If sending fails, the message stays
  in the form and the visitor is pointed to the address below it.

Visitors can also choose a service and fill in a date and place. These are optional and appear above the message in the
email. The choices are the services from the dashboard. Services marked
as an extra appear only after choosing a package; the server ignores an extra without one. The button on each service opens the form with that one chosen.

## Setup

### 1. Add a domain in Resend

1. Create an account at https://resend.com and choose **Add domain** on the Domains page.
2. Enter a subdomain, for example `updates.xkmedia.be`. Resend recommends this over the main domain. Region Ireland
   (`eu-west-1`) is the closest. This only decides where mail is sent from: Resend stores account data and logs in the US.
3. Keep the Return-Path subdomain that Resend proposes (`send`). Do not turn on receiving.

### 2. Add the DNS records at OVH

In the OVHcloud control panel, open the domain `xkmedia.be`, then its **DNS zone**, and add each record that Resend shows.
Copy the types and values exactly; Resend shows either TXT and MX records or CNAME records. OVH adds `.xkmedia.be` to the
name itself, so check that the full name in the zone matches Resend. With the example above, expect names ending in
`updates`, such as `send.updates` and `resend._domainkey.updates`.

**Only add records. Do not change or remove these existing ones on the main domain:**

- the MX records of `xkmedia.be`: without them you stop receiving mail
- the TXT record `v=spf1 include:mx.ovh.com -all`: your normal mailbox needs it. Do not add a second SPF record to the
  main domain either. Resend's SPF record belongs on the subdomain.

If Resend shows a record for the main domain itself (an empty name or `@`), stop and check which domain you added.
Then press verify in Resend. DNS changes can take a while to become visible.

### 3. Add the settings in Netlify

Create an API key in Resend with **Sending access**, limited to this domain. In Netlify, go to
**Project configuration > Environment variables** and add:

| Name | Value |
| - | - |
| `RESEND_API_KEY` | the API key; mark it as secret |
| `CONTACT_FROM` | a sender on the verified domain, such as `XKMedia <name@updates.xkmedia.be>`; not a secret |

Never put `NEXT_PUBLIC_` in front of these names. Start a new deploy afterwards, because Netlify only applies changed
variables to a new deploy. Then send yourself a test message through the form, and check the spam folder too.
To go back to the mail app version, remove either variable and deploy again.

## Files

- `components/ContactForm.tsx`: markup and texts to restyle. Keep the hidden `website` field and its `aria-hidden`.
- `app/contact/page.tsx`: the page around the form.
- `lib/contact-details.ts`: the optional fields and how they appear in the email.
- `app/contact/send/route.ts`: checks on the input, spam protection and limits.
- `netlify/edge-functions/contact-limit.ts`: the limit per visitor.
- `lib/email.ts`: the recipient address, the subject and the call to Resend.

## Limits

- Name up to 100 characters, message up to 1500, no attachments. The visitor gets no confirmation email.
- "Sent" means Resend accepted the message, not that it reached the inbox. Check the Resend dashboard if one is missing.
- Messages are not stored on the website. The Netlify log shows only a status or error type, no names, addresses or text.
- Spam protection: a hidden field, at least 3 seconds to fill in the form, and three limits.
  - Per IP address, Netlify stops more than 5 messages in 3 minutes (`netlify/edge-functions/contact-limit.ts`). It can
    take about 10 seconds before Netlify starts blocking. This does not work on your own computer.
  - Per IP address, the server itself allows 5 per 10 minutes. This one is weak, because it forgets on a restart.
  - For everyone together, the database allows 20 per hour and 60 per 24 hours. It stores only the count.
- An attacker can use up the shared limit, also by calling the database directly. Your inbox stays safe, but the form then
  refuses messages for a while and points visitors to the email address.
- Resend limits how many messages an account can send. When that is reached, visitors see the failure text.
