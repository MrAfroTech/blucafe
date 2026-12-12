import { useEffect } from 'react';
import { ordering, orderLinkProps, reserveLinkProps, restaurant } from '../data/restaurant';
import HappyHourCard from '../components/HappyHourCard';
import { ONLINE_ORDERING_LINK } from '../components/SiteNav';

const MENU_IMAGE = '/images/events/bluecafemenu.webp';

export default function MenuPage() {
  useEffect(() => {
    document.title = 'Menu & Prices | Blu Cafe, Ocoee, FL';
  }, []);

  return (
    <section className="section menu-page" aria-labelledby="menu-page-title">
      <div className="container">
        <p className="eyebrow">Our menu</p>
        <h1 id="menu-page-title" className="section-title">Blu Cafe menu</h1>
        {/* The client's own printed menu, shown as supplied. Tap to open full size. */}
        <a href={MENU_IMAGE} className="menu-image" target="_blank" rel="noopener">
          <img
            src={MENU_IMAGE}
            width="1545"
            height="2000"
            alt="Blu Cafe menu: Wings, Salads, Sides, Kids Menu, Beverages, Dessert, Main Entrees, Dinner Combos and Appetizers with prices"
          />
        </a>
        <HappyHourCard />
        <p className="menu-note">
          Questions? Call <a href={restaurant.phoneHref}>{restaurant.phone}</a>.
        </p>
        <div className="btn-row">
          {ONLINE_ORDERING_LINK && <a {...orderLinkProps} className="btn btn-primary btn-lg">{ordering.label}</a>}
          <a {...reserveLinkProps} className="btn btn-outline btn-lg">Reserve a Table</a>
        </div>
      </div>
    </section>
  );
}
