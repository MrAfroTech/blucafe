import { useEffect, useRef, useState } from 'react';
import { restaurant } from '../data/restaurant';
import { apiRequest } from '../lib/api';

/**
 * /reserve — Blu Cafe's own table-reservation page. Bookings go into the
 * restaurant's Shift4 reservations account (see server/shift4-reservations.js),
 * the same place Shift4's hosted page puts them.
 */
const MAX_PARTY = 14;
const EMPTY_GUEST = { firstName: '', lastName: '', phone: '', phoneType: 'cell', email: '', notificationType: 'text', notes: '', website: '' };

function todayLocal() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());
}

function formatWhen(date, time) {
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  const day = new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' });
  const h12 = ((hh + 11) % 12) + 1;
  return `${day} at ${h12}:${String(mm).padStart(2, '0')} ${hh < 12 ? 'AM' : 'PM'}`;
}

function Field({ id, label, error, children }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {error && <p className="field-error" id={`${id}-error`}>{error}</p>}
    </div>
  );
}

export default function ReservePage() {
  const [party, setParty] = useState({ partySize: '2', date: todayLocal(), time: '' });
  const [guest, setGuest] = useState(EMPTY_GUEST);
  const [step, setStep] = useState('party'); // party → details → booked
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const headingRef = useRef(null);

  useEffect(() => {
    document.title = 'Reserve a Table | Blu Cafe, Ocoee, FL';
  }, []);

  useEffect(() => {
    if (step !== 'party') headingRef.current?.focus();
  }, [step]);

  const setP = (k) => (e) => setParty((p) => ({ ...p, [k]: e.target.value }));
  const setG = (k) => (e) => setGuest((g) => ({ ...g, [k]: e.target.value }));
  const fieldProps = (id) => ({ id, 'aria-invalid': errors[id] ? 'true' : undefined, 'aria-describedby': errors[id] ? `${id}-error` : undefined });

  async function check(e) {
    e.preventDefault();
    setMessage('');
    setErrors({});
    setBusy(true);
    try {
      const data = await apiRequest('/api/reservations/availability', { method: 'POST', body: party });
      if (data.available) setStep('details');
      else setMessage(`No tables are available online for ${formatWhen(party.date, party.time)}. Try another time, or call us at ${restaurant.phone}.`);
    } catch (err) {
      setErrors(err.fields || {});
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function book(e) {
    e.preventDefault();
    setMessage('');
    setErrors({});
    setBusy(true);
    try {
      await apiRequest('/api/reservations', { method: 'POST', body: { ...party, ...guest } });
      setStep('booked');
    } catch (err) {
      setErrors(err.fields || {});
      setMessage(err.message);
      if (err.code === 'unavailable') setStep('party');
    } finally {
      setBusy(false);
    }
  }

  const when = party.date && party.time ? formatWhen(party.date, party.time) : '';

  return (
    <>
      <section className="hero hero-compact" aria-labelledby="reserve-title">
        <div className="hero-content">
          <p className="eyebrow eyebrow-light">{restaurant.address.city}, {restaurant.address.state}</p>
          <h1 id="reserve-title" className="hero-title">Reserve a table</h1>
          <p className="hero-tagline">Book your table at Blu Cafe. Groups larger than {MAX_PARTY}, please call {restaurant.phone}.</p>
        </div>
      </section>

      <section className="section" aria-label="Reservation">
        <div className="container reserve">
          {step === 'party' && (
            <form className="inquiry-form reserve-card" onSubmit={check} noValidate>
              <h2 className="reserve-title">Party size, date and time</h2>
              <div className="reserve-grid">
                <Field id="partySize" label="Guests" error={errors.partySize}>
                  <select {...fieldProps('partySize')} value={party.partySize} onChange={setP('partySize')}>
                    {Array.from({ length: MAX_PARTY }, (_, i) => String(i + 1)).map((n) => (
                      <option key={n} value={n}>{n} {n === '1' ? 'guest' : 'guests'}</option>
                    ))}
                  </select>
                </Field>
                <Field id="date" label="Date" error={errors.date}>
                  <input {...fieldProps('date')} type="date" min={todayLocal()} value={party.date} onChange={setP('date')} required />
                </Field>
                <Field id="time" label="Time" error={errors.time}>
                  <input {...fieldProps('time')} type="time" step="900" value={party.time} onChange={setP('time')} required />
                </Field>
              </div>
              {message && <p className="notice notice-error" role="alert">{message}</p>}
              <button type="submit" className="btn btn-primary btn-lg" disabled={busy}>
                {busy ? 'Checking…' : 'Find a table'}
              </button>
            </form>
          )}

          {step === 'details' && (
            <form className="inquiry-form reserve-card" onSubmit={book} noValidate>
              <h2 className="reserve-title" tabIndex={-1} ref={headingRef}>A table is available</h2>
              <p className="reserve-summary">
                <span><strong>{party.partySize} {party.partySize === '1' ? 'guest' : 'guests'}</strong> · {when}</span>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setStep('party')}>Change</button>
              </p>
              <div className="inquiry-grid">
                <Field id="firstName" label="First name" error={errors.firstName}>
                  <input {...fieldProps('firstName')} autoComplete="given-name" maxLength={60} value={guest.firstName} onChange={setG('firstName')} required />
                </Field>
                <Field id="lastName" label="Last name" error={errors.lastName}>
                  <input {...fieldProps('lastName')} autoComplete="family-name" maxLength={60} value={guest.lastName} onChange={setG('lastName')} required />
                </Field>
                <Field id="phone" label="Phone" error={errors.phone}>
                  <input {...fieldProps('phone')} type="tel" inputMode="tel" autoComplete="tel" maxLength={20} value={guest.phone} onChange={setG('phone')} required />
                </Field>
                <Field id="phoneType" label="Phone type">
                  <select id="phoneType" value={guest.phoneType} onChange={setG('phoneType')}>
                    <option value="cell">Cell</option>
                    <option value="home">Home</option>
                    <option value="office">Office</option>
                  </select>
                </Field>
                <Field id="email" label="Email" error={errors.email}>
                  <input {...fieldProps('email')} type="email" autoComplete="email" maxLength={120} value={guest.email} onChange={setG('email')} required />
                </Field>
                <Field id="notificationType" label="Confirm by">
                  <select id="notificationType" value={guest.notificationType} onChange={setG('notificationType')}>
                    <option value="text">Text</option>
                    <option value="call">Call</option>
                  </select>
                </Field>
              </div>
              <Field id="notes" label="Notes (optional)" error={errors.notes}>
                <textarea {...fieldProps('notes')} maxLength={500} value={guest.notes} onChange={setG('notes')} />
              </Field>
              <div className="hp-field" aria-hidden="true">
                <label htmlFor="website">Website</label>
                <input id="website" tabIndex={-1} autoComplete="off" value={guest.website} onChange={setG('website')} />
              </div>
              {message && <p className="notice notice-error" role="alert">{message}</p>}
              <button type="submit" className="btn btn-primary btn-lg" disabled={busy}>
                {busy ? 'Booking…' : 'Reserve table'}
              </button>
            </form>
          )}

          {step === 'booked' && (
            <div className="inquiry-form reserve-card" role="status">
              <h2 className="reserve-title" tabIndex={-1} ref={headingRef}>You’re booked!</h2>
              <p className="reserve-summary">
                <strong>{party.partySize} {party.partySize === '1' ? 'guest' : 'guests'}</strong> · {when}
              </p>
              <p>
                We’ll see you at {restaurant.name}, {restaurant.address.street}, {restaurant.address.city}. Need to change
                it? Call <a href={restaurant.phoneHref}>{restaurant.phone}</a>.
              </p>
              <div className="btn-row">
                <a href="/menu" className="btn btn-primary">See the menu</a>
                <a href="/" className="btn btn-outline">Back to home</a>
              </div>
            </div>
          )}

        </div>
      </section>
    </>
  );
}
