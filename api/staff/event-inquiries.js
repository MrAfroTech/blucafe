import { serviceClient } from '../../server/supabase.js';
import { allowMethods, handle, HttpError, readJson, sendJson } from '../../server/http.js';
import { getClient } from '../../server/clients.js';
import { requireStaff } from '../../server/staff-auth.js';
import { INQUIRY_STATUSES, inquiryView, isUuid } from '../../server/events.js';

/**
 * Staff only.
 * GET   /api/staff/event-inquiries?status=new|contacted|booked|declined — newest first (all when no status)
 * GET   /api/staff/event-inquiries?view=counts — { counts: { new } } for the tab badge
 * PATCH /api/staff/event-inquiries — { id, status }
 */
export default handle(async (req, res) => {
  if (!allowMethods(req, res, ['GET', 'PATCH'])) return;
  const client = await getClient();
  await requireStaff(req, client);
  const supabase = serviceClient();

  if (req.method === 'GET') {
    if (req.query?.view === 'counts') {
      const { count, error } = await supabase
        .from('client_event_inquiries')
        .select('id', { count: 'exact', head: true })
        .eq('client_id', client.id)
        .eq('status', 'new');
      if (error) throw error;
      sendJson(res, 200, { counts: { new: count || 0 } });
      return;
    }
    let q = supabase.from('client_event_inquiries').select('*').eq('client_id', client.id);
    if (INQUIRY_STATUSES.includes(req.query?.status)) q = q.eq('status', req.query.status);
    const { data, error } = await q.order('created_at', { ascending: false }).limit(100);
    if (error) throw error;
    sendJson(res, 200, { inquiries: data.map(inquiryView) });
    return;
  }

  const body = readJson(req);
  if (!isUuid(body.id)) throw new HttpError(400, 'Invalid request.');
  if (!INQUIRY_STATUSES.includes(body.status)) throw new HttpError(400, 'Unknown status.');
  const { data, error } = await supabase
    .from('client_event_inquiries')
    .update({ status: body.status })
    .eq('client_id', client.id)
    .eq('id', body.id)
    .select('*')
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new HttpError(404, 'Request not found.');
  sendJson(res, 200, { inquiry: inquiryView(data) });
});
