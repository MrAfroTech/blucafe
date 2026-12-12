import { eventCta, eventDate, eventTimeRange } from '../lib/events';

/** One upcoming event. Events without a photo show as a text card (no empty box). */
export default function EventCard({ event, headingLevel = 3, past = false }) {
  const Heading = `h${headingLevel}`;
  const cta = past && !event.ctaUrl ? null : eventCta(event);
  return (
    <li className="event-card">
      {event.imageUrl && (
        <div className="event-card-media">
          <img src={event.imageUrl} alt={event.imageAlt || event.title} loading="lazy" />
        </div>
      )}
      <div className="event-card-body">
        <p className="event-card-date">
          <time dateTime={event.startsAt}>{eventDate(event.startsAt)}</time> · {eventTimeRange(event)}
        </p>
        <Heading className="event-card-title">{event.title}</Heading>
        {event.description && <p className="event-card-desc">{event.description}</p>}
        <div className="event-card-foot">
          <span className="event-card-price">{past ? 'Past event' : event.priceText || 'Free'}</span>
          {cta && <a href={cta.href} target="_blank" rel="noopener" className={`btn ${past ? 'btn-outline' : 'btn-primary'} btn-sm`}>{cta.label}</a>}
        </div>
      </div>
    </li>
  );
}
