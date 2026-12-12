import { serviceClient } from '../server/supabase.js';
import { allowMethods, handle, readJson, sendJson } from '../server/http.js';
import { getClient } from '../server/clients.js';
import { enforceRateLimit } from '../server/rate-limit.js';
import { notifyNewInquiry, validateInquiry } from '../server/events.js';
import { siteOrigin } from '../server/orders.js';

/**
 * POST /api/event-inquiries — private event / party request from the Events
 * page. Public, validated and rate-limited per visitor. `website` is a hidden
 * honeypot field: bots that fill it get a normal-looking success and nothing
 * is saved. The owner is emailed (and the guest gets a confirmation) when
 * email is set up; the request is saved either way and shows on /staff.
 */
export default handle(async (req, res) => {
  if (!allowMethods(req, res, ['POST'])) return;
  const client = await getClient();
  const body = readJson(req);

  if (typeof body.website === 'string' && body.website.trim()) {
    sendJson(res, 201, { result: 'ok' });
    return;
  }

  await enforceRateLimit(req, 'eventInquiry', client);
  const row = validateInquiry(body);
  const { data, error } = await serviceClient()
    .from('client_event_inquiries')
    .insert({ ...row, client_id: client.id })
    .select('*')
    .single();
  if (error) throw error;

  await notifyNewInquiry(client, data, siteOrigin(req));
  sendJson(res, 201, { result: 'ok' });
});
