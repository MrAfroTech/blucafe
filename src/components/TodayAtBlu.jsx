import { useEffect, useState } from 'react';
import { ordering, orderLinkProps, reserveLinkProps, restaurant } from '../data/restaurant';
import { groupedHoursRows, hoursKnown, openStatus } from '../utils/hours';
import { ONLINE_ORDERING_LINK } from './SiteNav';

/** "Today at Blu Cafe" panel, built only from the published hours. */
export default function TodayAtBlu() {
  // The live "open now" status is worked out in the browser only, so the
  // pre-rendered page (what search engines read) never shows a stale one.
  const [now, setNow] = useState(null);

  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const status = now ? openStatus(now) : null;

  return (
    <div className="today" aria-labelledby="today-title">
      <h3 id="today-title" className="today-title">Today at {restaurant.name}</h3>
      {status ? (
        <>
          <p className={`today-status${status.isOpen ? ' is-open' : ''}`}>
            <span className="today-dot" aria-hidden="true" />
            {status.message}
          </p>
          {status.detail && <p className="today-detail">{status.detail}</p>}
          <p className="today-hours">{status.dayName}: {status.todayHours}</p>
        </>
      ) : hoursKnown ? (
        groupedHoursRows().map((h) => <p key={h.days} className="today-hours">{h.days}: {h.time}</p>)
      ) : (
        <>
          <p className="today-status">Call for today's hours</p>
          <p className="today-hours"><a href={restaurant.phoneHref}>{restaurant.phone}</a></p>
        </>
      )}
      <div className="today-actions">
        {ONLINE_ORDERING_LINK && <a {...orderLinkProps} className="btn btn-primary">{ordering.label}</a>}
        <a {...reserveLinkProps} className="btn btn-outline">Reserve a Table</a>
      </div>
    </div>
  );
}
