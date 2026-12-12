import { happyHour, happyHourKnown } from '../data/restaurant';

/**
 * Happy Hour card (days, times, specials) from src/data/restaurant.js.
 * Renders nothing until the client has supplied the happy-hour details.
 */
export default function HappyHourCard({ as: Heading = 'h2', className = '' }) {
  if (!happyHourKnown) return null;
  return (
    <div className={`happy-hour ${className}`}>
      <Heading>Happy Hour</Heading>
      <p className="happy-hour-when">{happyHour.days} · {happyHour.time}</p>
      {happyHour.specials.length > 0 && (
        <ul>{happyHour.specials.map((s) => <li key={s}>{s}</li>)}</ul>
      )}
    </div>
  );
}
