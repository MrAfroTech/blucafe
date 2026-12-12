import { allowMethods, handle, sendJson } from '../server/http.js';
import { getClient } from '../server/clients.js';
import { publicEventView, upcomingEvents } from '../server/events.js';

/**
 * GET /api/events — this deployment's client's published events that haven't
 * ended yet, soonest first. Public and read-only.
 */
export default handle(async (req, res) => {
  if (!allowMethods(req, res, ['GET'])) return;
  const client = await getClient();
  const events = await upcomingEvents(client);
  sendJson(res, 200, { events: events.map(publicEventView) });
});
