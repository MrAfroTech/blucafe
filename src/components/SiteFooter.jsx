import BrandMark from './BrandMark';
import { orderLinkProps, ordering, reserveLinkProps, restaurant, socialLinks } from '../data/restaurant';
import { groupedHoursRows, hoursKnown } from '../utils/hours';
import { ONLINE_ORDERING_LINK } from './SiteNav';

export default function SiteFooter() {
  const { address } = restaurant;
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div>
          <BrandMark className="footer-brand" />
          <p className="footer-tagline">{restaurant.tagline}</p>
        </div>
        <div>
          <h2 className="footer-heading">Visit</h2>
          <p>
            <a href={restaurant.mapsUrl} target="_blank" rel="noopener">
              {address.street}<br />{address.city}, {address.state} {address.zip}
            </a>
          </p>
          <p>
            <a href={restaurant.phoneHref}>{restaurant.phone}</a><br />
            <a href={`mailto:${restaurant.email}`}>{restaurant.email}</a>
          </p>
          {socialLinks.length > 0 && (
            <p>
              {socialLinks.map((l, i) => (
                <span key={l.label}>{i > 0 && ' · '}<a href={l.href} target="_blank" rel="noopener">{l.label}</a></span>
              ))}
            </p>
          )}
        </div>
        <div>
          <h2 className="footer-heading">Hours</h2>
          {hoursKnown
            ? groupedHoursRows().map((h) => <p key={h.days}>{h.days}<br />{h.time}</p>)
            : <p>Call for hours<br /><a href={restaurant.phoneHref}>{restaurant.phone}</a></p>}
        </div>
        <nav aria-label="Footer">
          <h2 className="footer-heading">Explore</h2>
          <ul className="footer-links">
            <li><a href="/menu">Menu</a></li>
            {ONLINE_ORDERING_LINK && <li><a {...orderLinkProps}>{ordering.label}</a></li>}
            <li><a href="/events">Events</a></li>
            <li><a {...reserveLinkProps}>Reserve a Table</a></li>
            <li><a href={restaurant.directionsUrl} target="_blank" rel="noopener">Directions</a></li>
          </ul>
        </nav>
      </div>
      <p className="footer-legal">
        <span>© {restaurant.fullName}</span>
        <a href="/privacy-policy">Privacy Policy</a>
        <a href="/terms-of-service">Terms of Service</a>
        <span>Powered by <a href="https://www.concier.io/restaurants?ref=blu-cafe" target="_blank" rel="noopener">Concier</a></span>
      </p>
    </footer>
  );
}
