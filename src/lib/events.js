import { useEffect, useState } from 'react';
import { TIMEZONE } from '../data/hours.js';
import { restaurant } from '../data/restaurant.js';

/** "Friday, December 18" in the restaurant's time zone. */
export function eventDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: TIMEZONE });
}

/** "7 PM", "7:30 PM" in the restaurant's time zone. */
export function eventTime(iso) {
  const d = new Date(iso);
  const minutes = d.toLocaleString('en-US', { minute: '2-digit', timeZone: TIMEZONE });
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: Number(minutes) ? '2-digit' : undefined, timeZone: TIMEZONE });
}

/** "7 PM – 11 PM" in the restaurant's time zone. */
export function eventTimeRange(e) {
  return `${eventTime(e.startsAt)} – ${eventTime(e.endsAt)}`;
}

/** The event's button: its own link, else Reserve a Table. */
export function eventCta(e) {
  if (e.ctaUrl) return { href: e.ctaUrl, label: e.ctaLabel || 'Get tickets' };
  return { href: restaurant.reservationsUrl, label: e.ctaLabel || 'Reserve a Table' };
}

/**
 * Upcoming published events from /api/events. `initial` is what the page was
 * pre-rendered with (may be stale); the browser always loads the current list.
 */
export function useUpcomingEvents(initial = null) {
  const [state, setState] = useState({ status: initial ? 'ready' : 'loading', events: initial || [] });
  useEffect(() => {
    let live = true;
    fetch('/api/events', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((data) => live && setState({ status: 'ready', events: data.events || [] }))
      .catch(() => live && setState((s) => ({ ...s, status: s.events.length ? 'ready' : 'error' })));
    return () => {
      live = false;
    };
  }, []);
  return state;
}
