import { allowMethods, handle, HttpError, readJson, sendJson } from '../../server/http.js';
import { checkAvailability, createReservation, getLocation, validateGuest, validateParty } from '../../server/shift4-reservations.js';

/**
 * POST /api/reservations — party (partySize, date, time) + guest (firstName,
 * lastName, phone, phoneType, email, notes, notificationType, website = honeypot).
 * Re-checks availability, then books the table in Blu Cafe's Shift4
 * reservations account. 201 { booked: true } or 409 when the time is taken.
 */
export default handle(async (req, res) => {
  if (!allowMethods(req, res, ['POST'])) return;
  const body = readJson(req);
  // Bots fill the hidden "website" field; answer as if booked and do nothing.
  if (String(body.website || '').trim()) {
    sendJson(res, 201, { booked: true });
    return;
  }
  const location = await getLocation();
  const party = validateParty(body, location.maxPartySize);
  const guest = validateGuest(body);
  const { available } = await checkAvailability(location, party);
  if (!available || !(await createReservation(location, party, guest))) {
    throw new HttpError(409, 'Sorry, that time is no longer available. Please pick another time.', 'unavailable');
  }
  sendJson(res, 201, { booked: true });
});
