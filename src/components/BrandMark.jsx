/**
 * Blu Cafe logo: the client's official logo (public/images/events/blucafelogo.webp,
 * trimmed of its white margin into public/images/logo.webp). Shown as-is,
 * never recolored, on its own white background.
 */
const LOGO_SRC = '/images/logo.webp';

export default function BrandMark({ className = '' }) {
  return <img src={LOGO_SRC} alt="Blu Cafe" width="205" height="125" className={`brand-logo ${className}`} />;
}
