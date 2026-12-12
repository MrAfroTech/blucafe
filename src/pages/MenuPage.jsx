import { useEffect } from 'react';
import { menuSections } from '../data/menu';
import { ordering, orderLinkProps, reserveLinkProps, restaurant } from '../data/restaurant';
import MenuSection from '../components/MenuSection';
import HappyHourCard from '../components/HappyHourCard';
import { ONLINE_ORDERING_LINK } from '../components/SiteNav';

export default function MenuPage() {
  useEffect(() => {
    document.title = 'Menu & Prices | Blu Cafe, Ocoee, FL';
  }, []);

  return (
    <section className="section menu-page" aria-labelledby="menu-page-title">
      <div className="container">
        <p className="eyebrow">Our menu</p>
        <h1 id="menu-page-title" className="section-title">Blu Cafe menu</h1>
        <nav className="menu-jump" aria-label="Menu sections">
          {menuSections.map((s) => <a key={s.id} href={`#${s.id}`}>{s.title}</a>)}
        </nav>
        <HappyHourCard />
        <div className="menu-columns menu-columns-full">
          {menuSections.map((s) => (
            <div key={s.id} id={s.id}>
              <MenuSection section={s} />
            </div>
          ))}
        </div>
        <p className="menu-note">
          All menu items are subject to change. Questions? Call <a href={restaurant.phoneHref}>{restaurant.phone}</a>.
        </p>
        <p className="menu-advisory">
          Consumer advisory: consuming raw or undercooked meats, poultry, seafood, shellfish, or eggs may increase your
          risk of foodborne illness, especially if you have certain medical conditions. 18% gratuity will be added to
          parties of 6 or more. 20% gratuity will be added to all special events.
        </p>
        <div className="btn-row">
          {ONLINE_ORDERING_LINK && <a {...orderLinkProps} className="btn btn-primary btn-lg">{ordering.label}</a>}
          <a {...reserveLinkProps} className="btn btn-outline btn-lg">Reserve a Table</a>
        </div>
      </div>
    </section>
  );
}
