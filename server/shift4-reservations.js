/**
 * Table reservations through Blu Cafe's existing Shift4 reservations account.
 *
 * Shift4's hosted page (reservations.shift4payments.com/#/<channel>) runs on
 * three public calls to its Lighthouse API: look up the location by channel,
 * check availability, create the reservation. Its CORS policy only allows
 * Shift4's own page, so the Blu Cafe /reserve page calls these through our
 * /api/reservations routes instead. Reservations land in Shift4 exactly as if
 * they were made on Shift4's page: same location, same staff tools.
 *
 * These endpoints are what Shift4's public page uses, not a documented partner
 * API, so they could change without notice; Shift4's own page stays the
 * fallback (restaurant.reservationsUrl).
 */
import { HttpError } from './http.js';
import { restaurant } from '../src/data/restaurant.js';

const API = 'https://lighthouse-api.harbortouch.com/api/v1/public/reservations';
const CHANNEL = /#\/([0-9a-f-]{36})$/i.exec(restaurant.reservationsUrl)?.[1];
const TIMEOUT_MS = 10_000;

const UNAVAILABLE = 'Online reservations are unavailable right now.';

async function call(path, init = {}) {
  let res;
  try {
    res = await fetch(`${API}${path}`, {
      ...init,
      headers: { Accept: 'application/json', ...(init.body ? { 'Content-Type': 'application/json; charset=UTF-8' } : {}) },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new HttpError(502, `${UNAVAILABLE} Please call us at ${restaurant.phone}.`, 'reservations_unreachable');
  }
  return res;
}

let cachedLocation = null;

/** Shift4 location (id, max party size) for Blu Cafe's reservations channel. */
export async function getLocation() {
  if (cachedLocation && cachedLocation.expires > Date.now()) return cachedLocation.value;
  if (!CHANNEL) throw new HttpError(503, UNAVAILABLE, 'reservations_not_configured');
  const res = await call(`/locations/${CHANNEL}`);
  if (!res.ok) throw new HttpError(502, `${UNAVAILABLE} Please call us at ${restaurant.phone}.`, 'reservations_unreachable');
  const { location } = await res.json();
  const value = { id: location.id, maxPartySize: Number(location.maxPartySize) || 14 };
  cachedLocation = { value, expires: Date.now() + 10 * 60_000 };
  return value;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Today's date in the restaurant's time zone, YYYY-MM-DD. */
function todayInRestaurantTz() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());
}

/** Party size, date and time → Shift4's local "YYYY-MM-DDTHH:mm:ss". */
export function validateParty(input, maxPartySize) {
  const fields = {};
  const size = Number(input.partySize);
  if (!Number.isInteger(size) || size < 1 || size > maxPartySize) fields.partySize = `Choose 1 to ${maxPartySize} guests.`;
  const date = String(input.date || '');
  if (!DATE_RE.test(date)) fields.date = 'Choose a date.';
  else if (date < todayInRestaurantTz()) fields.date = 'Choose today or a later date.';
  const time = String(input.time || '');
  if (!TIME_RE.test(time)) fields.time = 'Choose a time.';
  if (Object.keys(fields).length) {
    const err = new HttpError(400, 'Please check the highlighted fields.', 'invalid');
    err.fields = fields;
    throw err;
  }
  return { partySize: size, when: `${date}T${time}:00` };
}

/** { available, message } for one party size, date and time. */
export async function checkAvailability(location, party) {
  const qs = new URLSearchParams({ location: String(location.id), size: String(party.partySize), date: party.when, time: party.when });
  const res = await call(`/availability?${qs}`);
  if (!res.ok) throw new HttpError(502, `${UNAVAILABLE} Please call us at ${restaurant.phone}.`, 'reservations_unreachable');
  const data = await res.json();
  return { available: data.available === true };
}

const PHONE_TYPES = ['cell', 'home', 'office'];
const NOTIFY = ['text', 'call'];

/** Guest details, cleaned. US phone numbers only (as on Shift4's page for this location). */
export function validateGuest(input) {
  const fields = {};
  const firstName = String(input.firstName || '').trim();
  const lastName = String(input.lastName || '').trim();
  const email = String(input.email || '').trim();
  const notes = String(input.notes || '').trim();
  let digits = String(input.phone || '').replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('1')) digits = digits.slice(1);
  if (!firstName || firstName.length > 60) fields.firstName = 'Enter your first name.';
  if (!lastName || lastName.length > 60) fields.lastName = 'Enter your last name.';
  if (digits.length !== 10) fields.phone = 'Enter a 10-digit phone number.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) fields.email = 'Enter a valid email.';
  if (notes.length > 500) fields.notes = 'Keep notes under 500 characters.';
  const phoneType = PHONE_TYPES.includes(input.phoneType) ? input.phoneType : 'cell';
  const notificationType = NOTIFY.includes(input.notificationType) ? input.notificationType : 'text';
  if (Object.keys(fields).length) {
    const err = new HttpError(400, 'Please check the highlighted fields.', 'invalid');
    err.fields = fields;
    throw err;
  }
  return { firstName, lastName, phone: `+1${digits}`, phoneType, email, notes, notificationType };
}

/** Creates the reservation in Shift4. Returns false if the time was just taken (409). */
export async function createReservation(location, party, guest) {
  const res = await call('', {
    method: 'POST',
    body: JSON.stringify({
      locationId: location.id,
      statusId: 2,
      customerFullName: `${guest.firstName} ${guest.lastName}`,
      customerPhone: guest.phone,
      customerPhoneType: guest.phoneType,
      customerEmail: guest.email,
      notes: guest.notes,
      partyDate: party.when,
      partyTime: party.when,
      partySize: party.partySize,
      notificationType: guest.notificationType,
    }),
  });
  if (res.status === 409) return false;
  if (!res.ok) throw new HttpError(502, `We couldn't complete your reservation. Please call us at ${restaurant.phone}.`, 'reservation_failed');
  return true;
}
