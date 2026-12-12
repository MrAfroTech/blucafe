/**
 * Events Blu Cafe hosts, shown on /events (and the homepage strip).
 * For the client preview these are listed here; once db/005_events.sql is
 * applied, staff manage events from /staff and the page reads /api/events.
 * Times are restaurant-local (America/New_York) ISO strings.
 */
export const hostedEvents = [
  {
    id: 'dukes-and-boots-2026-12-10',
    title: 'Dukes & Boots',
    description:
      'Bigg Katz Entertainment brings Southern flavor to happy hour. Everyone eats free and ladies drink free 4–7 PM, plus a $500 mechanical bull competition. Sounds by DJ4D. Presented by Eat My Gritz.',
    startsAt: '2026-12-10T16:00:00-05:00',
    endsAt: '2026-12-10T19:00:00-05:00',
    imageUrl: '/images/events/dukes-and-boots-2026-12-10.jpeg',
    imageAlt: 'The Blu Cafe storefront at night with its lit sign: Everyone eats free 4–7 PM, ladies drink free 4–7 PM, $500 mechanical bull competition',
    priceText: 'Free entry',
    ctaLabel: 'Bigg Katz on Instagram',
    ctaUrl: 'https://www.instagram.com/biggkatzentertainment',
  },
];

/** Not yet ended, soonest first. */
export function upcomingHostedEvents(now = new Date()) {
  return hostedEvents.filter((e) => new Date(e.endsAt) > now).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

/** Already ended, most recent first. */
export function pastHostedEvents(now = new Date()) {
  return hostedEvents.filter((e) => new Date(e.endsAt) <= now).sort((a, b) => b.startsAt.localeCompare(a.startsAt));
}
