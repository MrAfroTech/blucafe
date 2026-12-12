/**
 * Events and private-event inquiries for this deployment's client
 * (db/005_events.sql). Public: published upcoming events, and the inquiry
 * form. Staff: manage events and inquiries.
 */
import { serviceClient } from './supabase.js';
import { HttpError } from './http.js';
import { emailConfigured, escapeHtml, sendClientEmail } from './notify.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const EVENT_TYPES = ['birthday', 'corporate', 'celebration', 'other'];
export const INQUIRY_STATUSES = ['new', 'contacted', 'booked', 'declined'];
// The guest gets a short "we got your request" email when email is set up.
const SEND_GUEST_CONFIRMATION = true;

export function isUuid(v) {
  return UUID_RE.test(String(v || ''));
}

function text(value, max) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ').trim().slice(0, max);
}

function line(value, max) {
  return text(value, max).replace(/\s+/g, ' ');
}

function fail(fields) {
  throw Object.assign(new HttpError(422, 'Please check the highlighted fields.', 'validation_failed'), { fields });
}

/**
 * "2026-12-18T19:00" in the restaurant's time zone -> UTC ISO string, or null.
 * Works out the zone's offset at that moment, so daylight saving is handled.
 */
export function zonedLocalToIso(local, timeZone) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(String(local || ''));
  if (!m) return null;
  const [y, mo, d, h, mi] = m.slice(1).map(Number);
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  const offsetAt = (ms) => {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
        .formatToParts(new Date(ms)).map((p) => [p.type, p.value]),
    );
    return Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute) - ms;
  };
  let ms = guess - offsetAt(guess);
  ms = guess - offsetAt(ms);
  const date = new Date(ms);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** UTC ISO -> "2026-12-18T19:00" in the restaurant's time zone (for staff forms). */
export function isoToZonedLocal(iso, timeZone) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
      .formatToParts(new Date(iso)).map((p) => [p.type, p.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

// ------------------------------------------------------------------ events

export function publicEventView(e) {
  return {
    id: e.id,
    title: e.title,
    description: e.description,
    startsAt: e.starts_at,
    endsAt: e.ends_at,
    imageUrl: e.image_url,
    priceText: e.price_text,
    ctaLabel: e.cta_label,
    ctaUrl: e.cta_url,
  };
}

export function staffEventView(e, client) {
  return {
    ...publicEventView(e),
    isPublished: e.is_published,
    startsLocal: isoToZonedLocal(e.starts_at, client.timezone),
    endsLocal: isoToZonedLocal(e.ends_at, client.timezone),
    createdAt: e.created_at,
    updatedAt: e.updated_at,
  };
}

/** Published events that haven't ended yet, soonest first. */
export async function upcomingEvents(client, limit = 50) {
  const { data, error } = await serviceClient()
    .from('client_events')
    .select('*')
    .eq('client_id', client.id)
    .eq('is_published', true)
    .gt('ends_at', new Date().toISOString())
    .order('starts_at', { ascending: true })
    .limit(limit);
  if (error) throw error;
  return data;
}

const httpsUrl = (v) => /^https:\/\/[^\s]+$/i.test(v);

/** Validates a staff event form. `partial` allows only some fields (PATCH). */
export function validateEvent(body, client, { partial = false } = {}) {
  const fields = {};
  const row = {};
  const has = (k) => body[k] !== undefined;

  if (!partial || has('title')) {
    row.title = line(body.title, 140);
    if (!row.title) fields.title = 'Add a title.';
  }
  if (!partial || has('description')) row.description = text(body.description, 2000) || null;
  if (!partial || has('startsLocal') || has('endsLocal')) {
    row.starts_at = zonedLocalToIso(body.startsLocal, client.timezone);
    row.ends_at = zonedLocalToIso(body.endsLocal, client.timezone);
    if (!row.starts_at) fields.startsLocal = 'Choose the start date and time.';
    if (!row.ends_at) fields.endsLocal = 'Choose the end date and time.';
    else if (row.starts_at && row.ends_at <= row.starts_at) fields.endsLocal = 'The end must be after the start.';
  }
  if (!partial || has('imageUrl')) {
    row.image_url = line(body.imageUrl, 500) || null;
    if (row.image_url && !httpsUrl(row.image_url) && !/^\/[^\s]*$/.test(row.image_url)) fields.imageUrl = 'Use an https:// image link.';
  }
  if (!partial || has('priceText')) row.price_text = line(body.priceText, 60) || null;
  if (!partial || has('ctaLabel')) row.cta_label = line(body.ctaLabel, 40) || null;
  if (!partial || has('ctaUrl')) {
    row.cta_url = line(body.ctaUrl, 500) || null;
    if (row.cta_url && !httpsUrl(row.cta_url)) fields.ctaUrl = 'Use an https:// link, or leave it blank to use the reservations link.';
  }
  if (!partial || has('isPublished')) row.is_published = body.isPublished === true;

  if (Object.keys(fields).length) fail(fields);
  return row;
}

// --------------------------------------------------------------- inquiries

/** Validates the public inquiry form. Throws 422 with field errors. */
export function validateInquiry(body) {
  const fields = {};
  const firstName = line(body.firstName, 60);
  const lastName = line(body.lastName, 60);
  const email = line(body.email, 120).toLowerCase();
  const phone = line(body.phone, 30);
  const eventDate = line(body.eventDate, 10);
  const startTime = line(body.startTime, 5);
  const partySize = Number.parseInt(body.partySize, 10);
  const eventType = line(body.eventType, 20);
  const areaPreference = line(body.areaPreference, 120);
  const message = text(body.message, 2000);

  if (!firstName) fields.firstName = 'Please enter your first name.';
  if (!lastName) fields.lastName = 'Please enter your last name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fields.email = 'Please enter a valid email.';
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) fields.phone = 'Please enter a valid phone number.';
  const today = new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(eventDate) || Number.isNaN(Date.parse(eventDate))) fields.eventDate = 'Choose the event date.';
  else if (eventDate < today) fields.eventDate = 'Choose a date in the future.';
  if (startTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime)) fields.startTime = 'Choose a start time.';
  if (!Number.isInteger(partySize) || partySize < 1 || partySize > 500) fields.partySize = 'Enter the number of guests.';
  if (!EVENT_TYPES.includes(eventType)) fields.eventType = 'Choose the type of event.';

  if (Object.keys(fields).length) fail(fields);
  return {
    first_name: firstName,
    last_name: lastName,
    email,
    phone,
    event_date: eventDate,
    start_time: startTime || null,
    party_size: partySize,
    event_type: eventType,
    area_preference: areaPreference || null,
    message: message || null,
  };
}

export function inquiryView(r) {
  return {
    id: r.id,
    firstName: r.first_name,
    lastName: r.last_name,
    email: r.email,
    phone: r.phone,
    eventDate: r.event_date,
    startTime: r.start_time ? r.start_time.slice(0, 5) : null,
    partySize: r.party_size,
    eventType: r.event_type,
    areaPreference: r.area_preference,
    message: r.message,
    status: r.status,
    createdAt: r.created_at,
  };
}

const TYPE_LABELS = { birthday: 'Birthday', corporate: 'Corporate', celebration: 'Celebration', other: 'Other' };

function prettyDate(ymd) {
  return new Date(`${ymd}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

function prettyTime(hhmm) {
  if (!hhmm) return 'not given';
  const [h, m] = hhmm.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}

function htmlEmail(lines, footer) {
  const para = (l) => (l ? `<p style="margin:0 0 6px">${escapeHtml(l)}</p>` : '<br>');
  return `<!doctype html><html><body style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#1d1d1d">${lines.map(para).join('')}<p style="margin-top:18px;color:#666;font-size:13px">${escapeHtml(footer)}</p></body></html>`;
}

/**
 * Emails the owner about a new inquiry (and the guest a confirmation).
 * Never throws: the inquiry is already saved and staff see it on the
 * dashboard either way. Returns true when the owner email went out.
 */
export async function notifyNewInquiry(client, row, origin) {
  const to = client.events_notify_email;
  if (!to || !emailConfigured(client)) {
    console.error('inquiry_email_skipped', { inquiryId: row.id, reason: !to ? 'no_events_notify_email' : 'email_not_configured' });
    return false;
  }
  const name = `${row.first_name} ${row.last_name}`;
  const details = [
    `Name: ${name}`,
    `Email: ${row.email}`,
    `Phone: ${row.phone}`,
    `Date: ${prettyDate(row.event_date)}`,
    `Start time: ${prettyTime(row.start_time?.slice(0, 5))}`,
    `Party size: ${row.party_size}`,
    `Type of event: ${TYPE_LABELS[row.event_type] || row.event_type}`,
    `Table/area preference: ${row.area_preference || 'none given'}`,
    `Message: ${row.message || '(none)'}`,
  ];
  let ownerSent = false;
  try {
    const lines = [`New private event request for ${client.name}:`, '', ...details, '', `Manage requests: ${origin}/staff`];
    await sendClientEmail(client, to, {
      subject: `New event request: ${name}, ${prettyDate(row.event_date)} (${row.party_size} guests)`,
      text: lines.join('\n'),
      html: htmlEmail(lines, client.name),
      replyTo: row.email,
    });
    ownerSent = true;
    await serviceClient().from('client_event_inquiries').update({ owner_notified_at: new Date().toISOString() }).eq('id', row.id);
  } catch (err) {
    console.error('inquiry_owner_email_failed', { inquiryId: row.id, message: err?.message });
  }
  if (SEND_GUEST_CONFIRMATION) {
    try {
      const lines = [
        `Hi ${row.first_name}, thanks for your interest in hosting your event at ${client.name}!`,
        '',
        `We received your request for ${prettyDate(row.event_date)} (${row.party_size} guests) and will be in touch soon.`,
        '',
        'If you have questions in the meantime, just reply to this email.',
      ];
      await sendClientEmail(client, row.email, {
        subject: `We got your event request — ${client.name}`,
        text: [...lines, '', client.name].join('\n'),
        html: htmlEmail(lines, client.name),
      });
    } catch (err) {
      console.error('inquiry_guest_email_failed', { inquiryId: row.id, message: err?.message });
    }
  }
  return ownerSent;
}
