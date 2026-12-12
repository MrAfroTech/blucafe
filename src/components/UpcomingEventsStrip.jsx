import EventCard from './EventCard';
import { upcomingHostedEvents } from '../data/events';

/** Homepage strip: the next 3 events, linking to /events. Hidden when there are none. */
export default function UpcomingEventsStrip() {
  const events = upcomingHostedEvents().slice(0, 3);
  if (!events.length) return null;
  return (
    <section className="section section-alt" aria-labelledby="home-events-title">
      <div className="container">
        <div className="events-strip-head">
          <div>
            <p className="eyebrow">What's on</p>
            <h2 id="home-events-title" className="section-title">Upcoming events</h2>
          </div>
          <a href="/events" className="btn btn-outline">All events</a>
        </div>
        <ul className="event-list">
          {events.map((e) => <EventCard key={e.id} event={e} />)}
        </ul>
      </div>
    </section>
  );
}
