import { serviceClient } from '../../server/supabase.js';
import { allowMethods, handle, HttpError, readJson, sendJson } from '../../server/http.js';
import { getClient } from '../../server/clients.js';
import { requireStaff } from '../../server/staff-auth.js';
import { isUuid, staffEventView, validateEvent } from '../../server/events.js';

const EDITOR_ROLES = ['owner', 'manager'];

/**
 * Staff only (owners and managers may change events; every staff member may view).
 * GET    /api/staff/events              — all events, upcoming first, then past
 * POST   /api/staff/events              — create { title, description, startsLocal, endsLocal,
 *                                          imageUrl, priceText, ctaLabel, ctaUrl, isPublished }
 *                                          (times are restaurant-local "YYYY-MM-DDTHH:MM")
 * PATCH  /api/staff/events              — { id, ...fields to change } (e.g. { id, isPublished })
 * DELETE /api/staff/events?id=...       — delete an event
 */
export default handle(async (req, res) => {
  if (!allowMethods(req, res, ['GET', 'POST', 'PATCH', 'DELETE'])) return;
  const client = await getClient();
  const staff = await requireStaff(req, client);
  const supabase = serviceClient();

  if (req.method === 'GET') {
    const { data, error } = await supabase
      .from('client_events')
      .select('*')
      .eq('client_id', client.id)
      .order('starts_at', { ascending: false })
      .limit(200);
    if (error) throw error;
    const now = new Date().toISOString();
    const upcoming = data.filter((e) => e.ends_at > now).reverse();
    const past = data.filter((e) => e.ends_at <= now);
    sendJson(res, 200, { events: [...upcoming, ...past].map((e) => staffEventView(e, client)) });
    return;
  }

  if (!EDITOR_ROLES.includes(staff.role)) throw new HttpError(403, 'Only an owner or manager can change events.', 'forbidden');

  if (req.method === 'POST') {
    const row = validateEvent(readJson(req), client);
    const { data, error } = await supabase.from('client_events').insert({ ...row, client_id: client.id }).select('*').single();
    if (error) throw error;
    sendJson(res, 201, { event: staffEventView(data, client) });
    return;
  }

  if (req.method === 'DELETE') {
    const id = req.query?.id;
    if (!isUuid(id)) throw new HttpError(400, 'Invalid event.');
    const { error } = await supabase.from('client_events').delete().eq('client_id', client.id).eq('id', id);
    if (error) throw error;
    sendJson(res, 200, { result: 'ok' });
    return;
  }

  const body = readJson(req);
  if (!isUuid(body.id)) throw new HttpError(400, 'Invalid event.');
  const row = validateEvent(body, client, { partial: true });
  if (!Object.keys(row).length) throw new HttpError(400, 'Nothing to change.');
  const { data, error } = await supabase
    .from('client_events')
    .update(row)
    .eq('client_id', client.id)
    .eq('id', body.id)
    .select('*')
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new HttpError(404, 'Event not found.');
  sendJson(res, 200, { event: staffEventView(data, client) });
});
