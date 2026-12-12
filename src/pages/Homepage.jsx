import LocationContact from '../components/LocationContact';
import HappyHourCard from '../components/HappyHourCard';
import UpcomingEventsStrip from '../components/UpcomingEventsStrip';
import { photos } from '../data/photos';
import { happyHourKnown, orderLinkProps, ordering, reserveLinkProps, restaurant } from '../data/restaurant';
import { ONLINE_ORDERING_LINK } from '../components/SiteNav';

export default function Homepage() {
  const hero = photos.hero;
  return (
    <>
      <section className="hero" aria-labelledby="home-title">
        {hero && (
          <div className="hero-media">
            <img src={hero.src} srcSet={hero.srcSet} sizes="100vw" alt={hero.alt} fetchpriority="high" />
          </div>
        )}
        <div className="hero-content">
          <p className="eyebrow eyebrow-light">{restaurant.address.city}, {restaurant.address.state}</p>
          <h1 id="home-title" className="hero-title">Welcome to Blu Cafe</h1>
          <p className="hero-tagline">{restaurant.intro}</p>
          <div className="hero-ctas">
            {ONLINE_ORDERING_LINK && <a {...orderLinkProps} className="btn btn-primary btn-lg">{ordering.label}</a>}
            <a href="/menu" className={`btn ${ONLINE_ORDERING_LINK ? 'btn-outline-light' : 'btn-primary'} btn-lg`}>View Menu</a>
            <a {...reserveLinkProps} className="btn btn-outline-light btn-lg">Reserve a Table</a>
          </div>
        </div>
      </section>
      <HappyHourSection />
      <UpcomingEventsStrip />
      <LocationContact />
    </>
  );
}

/** Happy Hour on the homepage: only once the details are supplied. */
function HappyHourSection() {
  if (!happyHourKnown) return null;
  return (
    <section className="section" aria-label="Happy Hour">
      <div className="container"><HappyHourCard /></div>
    </section>
  );
}
