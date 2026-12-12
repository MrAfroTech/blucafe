/**
 * Blu Cafe business information, as supplied by the client. Nothing is
 * invented: unknown values are null and the UI leaves them out.
 */
export const restaurant = {
  name: 'Blu Cafe',
  fullName: 'Blu Cafe',
  // TODO(blu-cafe): positioning line to confirm with the client.
  tagline: 'Family dining in Ocoee, FL',
  intro: 'Family-oriented dining, happy hour specials, seasonal specials, classic favorites and events.',
  address: {
    street: '9401 W Colonial Dr, Suite 546',
    city: 'Ocoee',
    state: 'FL',
    zip: '34761',
  },
  phone: '(407) 420-8672',
  phoneE164: '+14074208672',
  phoneHref: 'tel:+14074208672',
  email: 'BluCafe1LLC@gmail.com',
  website: 'https://blu-cafe.com',
  // Public site address (canonical links, sitemap, JSON-LD). Message links use
  // the SITE_URL env var.
  siteUrl: 'https://blu-cafe.com',
  // TODO(blu-cafe): add the real Facebook and Instagram profile URLs. Links
  // that are null are not shown.
  social: {
    facebook: null,
    instagram: null,
  },
  // TODO(blu-cafe): latitude/longitude for the JSON-LD geo (from Google Maps).
  geo: null,
  reservationsUrl: 'https://reservations.shift4payments.com/#/59158fad-23d3-4b6d-9124-f5f28ff8d107',
  directionsUrl:
    'https://www.google.com/maps/dir/?api=1&destination=' +
    encodeURIComponent('Blu Cafe, 9401 W Colonial Dr, Suite 546, Ocoee, FL 34761'),
  mapsUrl:
    'https://www.google.com/maps/search/?api=1&query=' +
    encodeURIComponent('Blu Cafe, 9401 W Colonial Dr, Suite 546, Ocoee, FL 34761'),
};

/** Social links that are set, for footers and the "no events" message. */
export const socialLinks = [
  { label: 'Instagram', href: restaurant.social.instagram },
  { label: 'Facebook', href: restaurant.social.facebook },
].filter((l) => l.href);

/**
 * Happy hour. TODO(blu-cafe): the days, times and specials have not been
 * supplied. While `days` is null the Happy Hour sections are not shown.
 * Example shape: { days: 'Friday & Saturday', time: '5 – 7 PM', specials: ['...'] }
 */
export const happyHour = {
  days: null,
  time: null,
  specials: [],
};

export const happyHourKnown = Boolean(happyHour.days && happyHour.time);

/**
 * Payment extras shown on the order page. `cashAppQr` is the restaurant's
 * official Cash App QR code (exported from Cash App); `zelleQr` is the Zelle
 * QR code from the owner's bank app. TODO(blu-cafe): add the files to
 * public/images/ once the accounts are supplied; null = not shown.
 */
export const payments = {
  cashAppQr: null,
  zelleQr: null,
};

/** How guests order: the site's own online ordering (pickup). */
// VITE_ORDER_DEMO=true points "Order Online" at the in-browser demo (/order/demo).
export const ordering = {
  url: import.meta.env.VITE_ORDER_DEMO === 'true' ? '/order/demo' : '/order',
  label: 'Order Online',
  external: false,
};

/** Props for any "order" link: opens a new tab only for external links. */
export const orderLinkProps = ordering.external
  ? { href: ordering.url, target: '_blank', rel: 'noopener' }
  : { href: ordering.url };

/** Props for the reservations link (external Shift4 page, new tab). */
export const reserveLinkProps = { href: restaurant.reservationsUrl, target: '_blank', rel: 'noopener' };
