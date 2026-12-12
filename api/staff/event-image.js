import { randomUUID } from 'node:crypto';
import { serviceClient } from '../../server/supabase.js';
import { allowMethods, handle, HttpError, readJson, sendJson } from '../../server/http.js';
import { getClient } from '../../server/clients.js';
import { requireStaff } from '../../server/staff-auth.js';

const BUCKET = 'client-event-images';
const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
// The browser shrinks photos before sending; Vercel caps request bodies at 4.5 MB.
const MAX_BYTES = 3 * 1024 * 1024;

/**
 * Staff only (owner/manager). POST /api/staff/event-image — { dataUrl }
 * Stores an event photo/flyer in the public client-event-images bucket under
 * this client's folder and returns { url } to use as the event's image.
 */
export default handle(async (req, res) => {
  if (!allowMethods(req, res, ['POST'])) return;
  const client = await getClient();
  const staff = await requireStaff(req, client);
  if (!['owner', 'manager'].includes(staff.role)) throw new HttpError(403, 'Only an owner or manager can change events.', 'forbidden');

  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(readJson(req).dataUrl || ''));
  if (!m) throw new HttpError(422, 'Choose a JPG, PNG or WebP image.', 'bad_image');
  const bytes = Buffer.from(m[2], 'base64');
  if (!bytes.length || bytes.length > MAX_BYTES) throw new HttpError(422, 'That image is too large. Try a smaller one.', 'image_too_large');

  const path = `${client.slug}/${randomUUID()}.${TYPES[m[1]]}`;
  const storage = serviceClient().storage.from(BUCKET);
  const { error } = await storage.upload(path, bytes, { contentType: m[1], cacheControl: '31536000', upsert: false });
  if (error) throw error;
  sendJson(res, 201, { url: storage.getPublicUrl(path).data.publicUrl });
});
