/**
 * Search-engine data for the static pages written by scripts/prerender.mjs:
 * page titles/descriptions and schema.org JSON-LD (Restaurant, Menu, Event)
 * built from the same data the site shows, so Google's copy never drifts.
 */
import { restaurant } from './restaurant.js';
import { menuSections } from './menu.js';
import { weeklyHours } from './hours.js';
import { upcomingHostedEvents } from './events.js';

const SITE = restaurant.siteUrl;
const abs = (path) => (/^https?:/.test(path) ? path : `${SITE}${path}`);
const dollars = (cents) => (cents / 100).toFixed(2);
const pad = (h) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;

// TODO(blu-cafe): replace with a real food photo once supplied. For now the
// share image is the real photo of the Blu Cafe storefront.
const SHARE_IMAGE = '/images/events/dukes-and-boots-2026-12-10.jpeg';

function openingHours() {
  const groups = new Map();
  for (const h of weeklyHours) {
    if (h.open == null) continue;
    const key = `${h.open}-${h.close}`;
    if (!groups.has(key)) groups.set(key, { open: h.open, close: h.close, days: [] });
    groups.get(key).days.push(h.day);
  }
  return [...groups.values()].map((g) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: g.days, opens: pad(g.open), closes: pad(g.close) }));
}

function postalAddress() {
  const { address } = restaurant;
  return {
    '@type': 'PostalAddress',
    streetAddress: address.street,
    addressLocality: address.city,
    addressRegion: address.state,
    postalCode: address.zip,
    addressCountry: 'US',
  };
}

/** schema.org Menu with every section and item (one offer per size). */
export function menuJsonLd() {
  return {
    '@type': 'Menu',
    '@id': abs('/menu#menu'),
    name: `${restaurant.fullName} menu`,
    url: abs('/menu'),
    hasMenuSection: menuSections.map((s) => ({
      '@type': 'MenuSection',
      name: s.title,
      hasMenuItem: s.items.map((item) => ({
        '@type': 'MenuItem',
        name: item.name,
        ...(item.description ? { description: item.description } : {}),
        offers: item.prices.map((cents, i) => ({
          '@type': 'Offer',
          price: dollars(cents),
          priceCurrency: 'USD',
          ...(s.sizes?.length > 1 ? { name: s.sizes[i] } : {}),
        })),
      })),
    })),
  };
}

/** schema.org Restaurant. */
export function restaurantJsonLd({ withMenu = false } = {}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    '@id': abs('/#restaurant'),
    name: restaurant.fullName,
    url: abs('/'),
    telephone: restaurant.phoneE164,
    email: restaurant.email,
    image: [abs(SHARE_IMAGE)],
    servesCuisine: ['American', 'Southern', 'Seafood', 'Wings'],
    priceRange: '$$',
    address: postalAddress(),
    ...(restaurant.geo ? { geo: { '@type': 'GeoCoordinates', latitude: restaurant.geo.lat, longitude: restaurant.geo.lng } } : {}),
    openingHoursSpecification: openingHours(),
    hasMenu: withMenu ? menuJsonLd() : abs('/menu'),
    acceptsReservations: restaurant.reservationsUrl,
    paymentAccepted: 'Cash App, Zelle',
    potentialAction: {
      '@type': 'OrderAction',
      target: { '@type': 'EntryPoint', urlTemplate: abs('/order'), actionPlatform: ['http://schema.org/DesktopWebPlatform', 'http://schema.org/MobileWebPlatform'] },
      deliveryMethod: 'http://purl.org/goodrelations/v1#DeliveryModePickUp',
    },
    ...(Object.values(restaurant.social).some(Boolean) ? { sameAs: Object.values(restaurant.social).filter(Boolean) } : {}),
  };
}

/** schema.org Event for each upcoming event, located at Blu Cafe. */
export function eventsJsonLd() {
  return upcomingHostedEvents().map((e) => ({
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: e.title,
    ...(e.description ? { description: e.description } : {}),
    startDate: e.startsAt,
    endDate: e.endsAt,
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: { '@type': 'Place', name: restaurant.fullName, address: postalAddress() },
    ...(e.imageUrl ? { image: [abs(e.imageUrl)] } : {}),
    organizer: { '@type': 'Organization', name: restaurant.fullName, url: abs('/') },
    offers: {
      '@type': 'Offer',
      url: e.ctaUrl || restaurant.reservationsUrl,
      ...(e.priceText && /free/i.test(e.priceText) ? { price: '0', priceCurrency: 'USD' } : {}),
      availability: 'https://schema.org/InStock',
    },
  }));
}

/** Per-page head tags for the static pages. */
export const seoPages = {
  home: {
    path: '/',
    title: 'Blu Cafe | Family Dining & Happy Hour in Ocoee, FL',
    description: 'Family dining, happy hour and events at Blu Cafe in Ocoee, FL. Order online for pickup or reserve a table.',
    image: SHARE_IMAGE,
    jsonLd: () => restaurantJsonLd(),
  },
  menu: {
    path: '/menu',
    title: 'Menu & Prices | Blu Cafe, Ocoee, FL',
    description: 'Blu Cafe menu with prices: wings, lamb chops, lobster tail, salmon, appetizers and sides. Family dining in Ocoee; order online.',
    image: SHARE_IMAGE,
    jsonLd: () => restaurantJsonLd({ withMenu: true }),
  },
  events: {
    path: '/events',
    title: 'Events at Blu Cafe | Ocoee, FL',
    description: 'Events, happy hours and private parties at Blu Cafe in Ocoee, FL. See what’s on, reserve a table or book your event.',
    image: SHARE_IMAGE,
    jsonLd: () => {
      const events = eventsJsonLd();
      return events.length ? [restaurantJsonLd(), ...events] : restaurantJsonLd();
    },
  },
  privacy: {
    path: '/privacy-policy',
    title: 'Privacy Policy | Blu Cafe',
    description: 'How Blu Cafe in Ocoee, FL uses your information when you order online, contact us or book an event.',
    image: SHARE_IMAGE,
  },
  terms: {
    path: '/terms-of-service',
    title: 'Terms of Service | Blu Cafe',
    description: 'Online ordering, payment, pickup and message terms for Blu Cafe in Ocoee, FL. Family dining and happy hour.',
    image: SHARE_IMAGE,
  },
};

export const SITE_URL = SITE;
