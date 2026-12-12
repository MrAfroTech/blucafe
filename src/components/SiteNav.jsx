import { useState } from 'react';
import BrandMark from './BrandMark';
import { orderLinkProps, ordering, reserveLinkProps, restaurant } from '../data/restaurant';

// "Order Online" only shows once VITE_ONLINE_ORDERING=true is set for the
// build (or VITE_ORDER_DEMO=true, which links the demo instead), so ordering
// isn't linked from the live site until the menu is verified.
export const ONLINE_ORDERING_LINK = import.meta.env.VITE_ONLINE_ORDERING === 'true' || import.meta.env.VITE_ORDER_DEMO === 'true';

const LINKS = [
  { href: '/menu', label: 'Menu', page: 'menu' },
  ...(ONLINE_ORDERING_LINK ? [{ ...orderLinkProps, label: ordering.label, page: 'order' }] : []),
  { href: '/events', label: 'Events', page: 'events' },
  { ...reserveLinkProps, label: 'Reserve', page: 'reserve' },
  { href: restaurant.phoneHref, label: 'Call', cta: true },
];

export default function SiteNav({ page }) {
  const [open, setOpen] = useState(false);

  return (
    <header className="site-nav">
      <div className="site-nav-inner">
        <a href="/" className="site-nav-brand" aria-label="Blu Cafe home">
          <BrandMark />
        </a>
        <button
          type="button"
          className="site-nav-toggle"
          aria-expanded={open}
          aria-controls="site-nav-links"
          onClick={() => setOpen((o) => !o)}
        >
          <span className="sr-only">Menu</span>
          <span className="site-nav-toggle-bars" aria-hidden="true" />
        </button>
        <nav id="site-nav-links" className={`site-nav-links${open ? ' is-open' : ''}`} aria-label="Primary">
          {LINKS.map(({ label, page: linkPage, cta, ...linkProps }) => (
            <a
              key={label}
              {...linkProps}
              className={`site-nav-link${cta ? ' site-nav-cta' : ''}`}
              aria-current={linkPage && linkPage === page ? 'page' : undefined}
              onClick={() => setOpen(false)}
            >
              {cta ? `Call ${restaurant.phone}` : label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}
