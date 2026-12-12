import { useEffect, useState } from 'react';
import EventCard from '../components/EventCard';
import HappyHourCard from '../components/HappyHourCard';
import { pastHostedEvents, upcomingHostedEvents } from '../data/events';
import { reserveLinkProps, restaurant, socialLinks } from '../data/restaurant';
import { apiRequest } from '../lib/api';

export default function EventsPage() {
  useEffect(() => {
    document.title = 'Events at Blu Cafe | Ocoee, FL';
  }, []);

  const upcoming = upcomingHostedEvents();
  const past = pastHostedEvents().slice(0, 6);

  return (
    <>
      <section className="hero hero-compact" aria-labelledby="events-title">
        <div className="hero-content">
          <p className="eyebrow eyebrow-light">{restaurant.address.city}, {restaurant.address.state}</p>
          <h1 id="events-title" className="hero-title">Events at Blu Cafe</h1>
          <p className="hero-tagline">Happy hours, parties and special nights, plus private events and celebrations.</p>
          <div className="hero-ctas">
            <a href="#upcoming" className="btn btn-primary btn-lg">See upcoming events</a>
            <a href="#private-events" className="btn btn-outline-light btn-lg">Book a private event</a>
          </div>
        </div>
      </section>

      <section id="upcoming" className="section" aria-labelledby="upcoming-title">
        <div className="container">
          <h2 id="upcoming-title" className="section-title">Upcoming events</h2>
          {upcoming.length ? (
            <ul className="event-list">
              {upcoming.map((e) => <EventCard key={e.id} event={e} />)}
            </ul>
          ) : (
            <div className="events-empty">
              <p><strong>No events scheduled right now.</strong></p>
              <p>
                Follow us{socialLinks.length ? ' on ' : ' '}
                {socialLinks.map((l, i) => (
                  <span key={l.label}>{i > 0 && ' and '}<a href={l.href} target="_blank" rel="noopener">{l.label}</a></span>
                ))}
                {' '}for announcements, or call <a href={restaurant.phoneHref}>{restaurant.phone}</a>.
              </p>
            </div>
          )}
          <HappyHourCard as="h3" className="events-happy-hour" />
        </div>
      </section>

      {past.length > 0 && (
        <section className="section section-alt" aria-labelledby="past-title">
          <div className="container">
            <h2 id="past-title" className="section-title">Recent events at Blu Cafe</h2>
            <ul className="event-list">
              {past.map((e) => <EventCard key={e.id} event={e} past />)}
            </ul>
          </div>
        </section>
      )}

      <section id="private-events" className="section" aria-labelledby="private-title">
        <div className="container inquiry">
          <div>
            <p className="eyebrow">Private events &amp; parties</p>
            <h2 id="private-title" className="section-title">Host your event at Blu Cafe</h2>
            <p className="section-lead">
              Birthdays, corporate gatherings and celebrations. Tell us about your event and we'll get back to you.
            </p>
            <p>Prefer to talk? Call <a href={restaurant.phoneHref}>{restaurant.phone}</a>.</p>
            <p className="menu-advisory">20% gratuity will be added to all special events.</p>
            <div className="btn-row">
              <a {...reserveLinkProps} className="btn btn-outline">Reserve a Table</a>
            </div>
          </div>
          <InquiryForm />
        </div>
      </section>
    </>
  );
}

const EMPTY = {
  firstName: '', lastName: '', email: '', phone: '', eventDate: '', startTime: '',
  partySize: '', eventType: '', areaPreference: '', message: '', website: '',
};

const EVENT_TYPES = [
  ['birthday', 'Birthday'],
  ['corporate', 'Corporate'],
  ['celebration', 'Celebration'],
  ['other', 'Other'],
];

function validate(v) {
  const e = {};
  if (!v.firstName.trim()) e.firstName = 'Please enter your first name.';
  if (!v.lastName.trim()) e.lastName = 'Please enter your last name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) e.email = 'Please enter a valid email.';
  const digits = v.phone.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) e.phone = 'Please enter a valid phone number.';
  if (!v.eventDate) e.eventDate = 'Choose the event date.';
  const size = Number.parseInt(v.partySize, 10);
  if (!Number.isInteger(size) || size < 1 || size > 500) e.partySize = 'Enter the number of guests.';
  if (!v.eventType) e.eventType = 'Choose the type of event.';
  return e;
}

/** Private event / party inquiry. Hidden `website` field is a honeypot for bots. */
function InquiryForm() {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle'); // idle | sending | sent
  const [submitError, setSubmitError] = useState('');
  const set = (k) => (ev) => setValues((v) => ({ ...v, [k]: ev.target.value }));
  const today = new Date().toISOString().slice(0, 10);

  async function submit(ev) {
    ev.preventDefault();
    setSubmitError('');
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length) return;
    setStatus('sending');
    try {
      await apiRequest('/api/event-inquiries', { method: 'POST', body: values });
      setStatus('sent');
    } catch (err) {
      setStatus('idle');
      setErrors(err.fields || {});
      setSubmitError(`${err.message} You can also call us at ${restaurant.phone}.`);
    }
  }

  if (status === 'sent') {
    return (
      <div className="inquiry-thanks" role="status">
        <h3>Thank you, {values.firstName.trim()}!</h3>
        <p>We received your request and will be in touch soon. Questions in the meantime? Call {restaurant.phone}.</p>
      </div>
    );
  }

  const field = (key, label, props = {}) => (
    <div className="field">
      <label htmlFor={`inq-${key}`}>{label}</label>
      <input
        id={`inq-${key}`}
        value={values[key]}
        onChange={set(key)}
        aria-invalid={errors[key] ? 'true' : undefined}
        aria-describedby={errors[key] ? `inq-${key}-error` : undefined}
        {...props}
      />
      {errors[key] && <p className="field-error" id={`inq-${key}-error`}>{errors[key]}</p>}
    </div>
  );

  return (
    <form className="inquiry-form" onSubmit={submit} noValidate>
      <div className="inquiry-grid">
        {field('firstName', 'First name', { autoComplete: 'given-name', maxLength: 60, required: true })}
        {field('lastName', 'Last name', { autoComplete: 'family-name', maxLength: 60, required: true })}
        {field('email', 'Email', { type: 'email', autoComplete: 'email', maxLength: 120, required: true })}
        {field('phone', 'Phone', { type: 'tel', autoComplete: 'tel', inputMode: 'tel', maxLength: 30, required: true })}
        {field('eventDate', 'Event date', { type: 'date', min: today, required: true })}
        {field('startTime', 'Start time', { type: 'time' })}
        {field('partySize', 'Party size', { type: 'number', inputMode: 'numeric', min: 1, max: 500, required: true })}
        <div className="field">
          <label htmlFor="inq-eventType">Type of event</label>
          <select
            id="inq-eventType"
            value={values.eventType}
            onChange={set('eventType')}
            aria-invalid={errors.eventType ? 'true' : undefined}
            aria-describedby={errors.eventType ? 'inq-eventType-error' : undefined}
            required
          >
            <option value="">Choose…</option>
            {EVENT_TYPES.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
          {errors.eventType && <p className="field-error" id="inq-eventType-error">{errors.eventType}</p>}
        </div>
      </div>
      {field('areaPreference', 'Table / area preference (optional)', { maxLength: 120 })}
      <div className="field">
        <label htmlFor="inq-message">Message (optional)</label>
        <textarea id="inq-message" value={values.message} onChange={set('message')} maxLength={2000} />
      </div>
      <div className="hp-field" aria-hidden="true">
        <label htmlFor="inq-website">Website</label>
        <input id="inq-website" tabIndex={-1} autoComplete="off" value={values.website} onChange={set('website')} />
      </div>
      {submitError && <p className="notice notice-error" role="alert">{submitError}</p>}
      <button type="submit" className="btn btn-primary btn-lg" disabled={status === 'sending'}>
        {status === 'sending' ? 'Sending…' : 'Send request'}
      </button>
    </form>
  );
}
