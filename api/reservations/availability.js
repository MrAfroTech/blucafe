import { allowMethods, handle, readJson, sendJson } from '../../server/http.js';
import { checkAvailability, getLocation, validateParty } from '../../server/shift4-reservations.js';

/**
 * POST /api/reservations/availability — { partySize, date: "YYYY-MM-DD", time: "HH:mm" }
 * → { available }. Asks Blu Cafe's Shift4 reservations account.
 */
export default handle(async (req, res) => {
  if (!allowMethods(req, res, ['POST'])) return;
  const location = await getLocation();
  const party = validateParty(readJson(req), location.maxPartySize);
  sendJson(res, 200, await checkAvailability(location, party));
});
