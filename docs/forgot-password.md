# Forgot password (admin)

Lets the site owner choose a new admin password without knowing the old one.

## How to use it

1. On `/admin/login`, choose "Wachtwoord vergeten?".
2. Enter the admin email address and choose "Link versturen".
3. Open the link in the mail **in the same browser** (same device and browser profile, not a private window).
4. The link signs you in and opens `/admin/password`, where you set the new password.

If a link has expired, was already used or was opened in another browser, you return to the request form with a message and can
ask for a new one. Use only the newest mail.

## Required Supabase settings

In the Supabase dashboard, go to **Authentication > URL Configuration**:

- **Site URL**: `https://xkmedia.be`
- **Redirect URLs**, add both:
  - `https://xkmedia.be/auth/callback`
  - `http://localhost:3000/auth/callback`

The return address uses the origin on which the form was opened. If that address is not in the list, Supabase sends the visitor to
the Site URL instead and the reset does not work. This applies to `www.xkmedia.be` and Netlify preview addresses too.

The code is written for the default "Reset password" mail template (`{{ .ConfirmationURL }}`), so no template change is needed.

## Mail limits

Supabase's built-in mail service is meant for testing and is heavily rate limited: only a few mails per hour for the whole
project. For dependable delivery, set up your own SMTP provider in the Supabase authentication settings.

The form shows the same confirmation whether or not the address exists. It also shows it when Supabase refuses to send, for
example because of a rate limit, since that error can reveal that an account exists. If no mail arrives, check spam, wait, and
look at the authentication logs in Supabase. Only a missing connection is shown as an error.

## How it works

- The request stores a secret (the PKCE verifier) in a cookie in the browser. The mail link returns to `/auth/callback` with a
  one-time code, which is useless without that cookie. That is why the same browser is needed.
- `/auth/callback` is a server route, not a page. No browser code runs there, so only the server exchanges the code. It then
  stores the session in cookies.
- Redirects from the callback use fixed, relative addresses. They cannot be changed through the link and do not depend on the
  host name the server sees behind Netlify.

## Files

- `app/auth/callback/route.ts`: exchanges the code and redirects (behaviour only).
- `app/admin/forgot-password/page.tsx`: reads whether the visitor came from a failed link.
- `app/admin/forgot-password/ForgotPasswordForm.tsx`: sends the request; **markup and text to restyle**.
- `app/admin/login/page.tsx`: contains the link to the form.
- `app/admin/password/page.tsx`: the existing page where the new password is set.
- `proxy.ts`: allows `/admin/forgot-password` without signing in.

## Limits

- Opening the link signs you in. If you leave without setting a new password, the old one keeps working.
- Some mail scanners open links in advance, which can use up the link. Request a new one if a fresh link fails.
- Changing the email address, or recovering without access to the mailbox, must be done in the Supabase dashboard.
