# Blu Cafe

Website and online ordering for **Blu Cafe**, 9401 W Colonial Dr, Suite 546,
Ocoee, FL 34761, built from the Zaddys template: Vite + React 18, minimal
path routing, one CSS file, content in data modules, Vercel functions in
`/api`, shared multi-client Supabase project (salesMastery).

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # dist/ (pre-renders Home, Menu, Events, Privacy, Terms)
```

## Where things live

| What | File |
| --- | --- |
| Colors and fonts (Fraunces + DM Sans) | `src/styles.css` (`:root`), `src/main.jsx` |
| Menu and prices (from the printed menu) | `src/data/menu.js` |
| Hours: the only place to edit them (also gate online ordering) | `src/data/hours.js` |
| Address, phone, email, reservations link, social, Happy Hour | `src/data/restaurant.js` |
| Events shown on `/events` (client preview) | `src/data/events.js` |
| SEO titles, descriptions, JSON-LD | `src/data/seo.js` |
| Menu seed SQL (clients row + menu_items) | `db/blu-cafe-seed.sql` (from `node scripts/menu-seed.mjs`) |

Routes: `/`, `/menu`, `/events`, `/order`, `/order/status/:token`, `/staff`,
`/privacy-policy`, `/terms-of-service`. Reservations link out to Shift4.

## Open items (search the code for `TODO(blu-cafe)`)

- Logo file (`src/components/BrandMark.jsx`); a text wordmark stands in.
- Food / room photos (`src/data/photos.js`); share image is the storefront photo for now.
- Facebook / Instagram URLs, map coordinates (`src/data/restaurant.js`).
- Happy Hour days, times and specials (`happyHour` in `src/data/restaurant.js`; hidden until set).
- Cash App / Zelle accounts and QR codes (`clients` row, `payments` in `src/data/restaurant.js`).
- Menu choices (wing flavor, two sides, fried/grilled, drink flavor): the Zaddys
  ordering flow has no per-item options or order notes yet.

## Database (shared salesMastery project — never create a new one)

Run in order: `db/schema.sql`, `002`–`004` (already live, shared with Zaddys),
then `db/005_events.sql` (events + inquiries + event image bucket),
`db/006_ready_for_pickup.sql` (ready-for-pickup step + message) and
`db/blu-cafe-seed.sql`. Then link staff in `client_users`.

Note: the API and the database only serve clients whose `status = 'active'`,
so to test on the Vercel URL set `status = 'active'` with
`online_ordering_enabled = false`, and turn ordering on to test checkout.

## Online ordering

Same as Zaddys (Cash App / Zelle, staff-verified payments, email updates via
SES, loyalty, review requests, Sales dashboard), plus:

- Ordering only while open (Fri/Sat 5–10 PM, from `src/data/hours.js`), enforced
  in the browser and in `api/orders.js`.
- Text-message updates are hidden until the client has an SMS number.
- Staff **Mark ready for pickup** emails the customer and shows on the status page.

## Events

- Public: `GET /api/events`, `POST /api/event-inquiries` (honeypot + per-IP rate limit).
- Staff: `/api/staff/events` (GET/POST/PATCH/DELETE), `/api/staff/event-inquiries`
  (GET/PATCH), `/api/staff/event-image` (upload).
- New inquiries email `clients.events_notify_email`; the guest gets a confirmation.
- The preview `/events` page reads `src/data/events.js`; the staff Events tab is not built yet.

## Environment (Vercel)

See `.env.example`. `CLIENT_SLUG=blu-cafe`; a new `ORDER_LINK_SECRET`; the
rest is shared with Zaddys. `VITE_ONLINE_ORDERING=true` once the menu is verified.
