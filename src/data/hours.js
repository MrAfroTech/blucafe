/**
 * Blu Cafe opening hours: the single source for every place hours appear
 * (Today panel, Visit section, footer, ordering open/closed, and the JSON-LD).
 *
 * Entries are 24h, restaurant-local, Monday through Sunday; fractions are
 * minutes (20.5 = 8:30 PM); open: null = closed that day.
 */
export const TIMEZONE = 'America/New_York';

export const weeklyHours = [
  { day: 'Monday', open: null },
  { day: 'Tuesday', open: null },
  { day: 'Wednesday', open: null },
  { day: 'Thursday', open: null },
  { day: 'Friday', open: 17, close: 22 },
  { day: 'Saturday', open: 17, close: 22 },
  { day: 'Sunday', open: null },
];
