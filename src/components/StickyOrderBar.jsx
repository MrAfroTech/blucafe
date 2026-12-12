import { ordering, orderLinkProps, restaurant } from '../data/restaurant';
import { ONLINE_ORDERING_LINK } from './SiteNav';

/**
 * Mobile-only sticky bar: Menu | Order Online | Directions. Until online
 * ordering is switched on (VITE_ONLINE_ORDERING), the middle button calls.
 */
export default function StickyOrderBar() {
  return (
    <div className="sticky-order" role="region" aria-label="Quick actions">
      <a href="/menu" className="sticky-order-side">Menu</a>
      {ONLINE_ORDERING_LINK
        ? <a {...orderLinkProps} className="sticky-order-main">{ordering.label}</a>
        : <a href={restaurant.phoneHref} className="sticky-order-main">Call</a>}
      <a href={restaurant.directionsUrl} target="_blank" rel="noopener" className="sticky-order-side">Directions</a>
    </div>
  );
}
