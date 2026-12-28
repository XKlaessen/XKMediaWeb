# Demo with example content

Runs the site on your computer, filled with example albums and photos. Use it to work on the design.

The demo uses the same code as the real site, so your design changes show up immediately. Its content is separate:
nothing is read from or written to the real database or photo storage, and nothing appears on the live site.

## Starting it

1. Stop `npm run dev` if it is running. Next.js allows one development server per project.
2. Run `npm run demo` and open http://localhost:3001.
3. Press Ctrl+C to stop.

The terminal also shows the client links of the private albums. In the dashboard, any email address and password work.
You can add, delete and reorder freely: everything is reset when the demo restarts.

## Changing the content

- **Photos:** put your own photos in `demo/photos/`. With fewer than 24, the demo also uses crops of them for variety.
  The folder is not committed. On another computer, add a few photos before starting.
- **Albums:** change the titles and numbers at the top of `demo/content.mjs`.

## Limits

- Password reset emails and the contact form's direct sending do not work in the demo.
- `demo/server.mjs` imitates only the database calls the site makes now. A new kind of call may need adding there.
