import { useCallback, useEffect, useRef, useState } from 'react';
import MenuItemCard from '../components/order/MenuItemCard';
import { groupByCategory } from '../lib/menuGroups';
import CartPanel from '../components/order/CartPanel';
import CustomerFields, { customerPayload, EMPTY_CUSTOMER, validateCustomer } from '../components/order/CustomerFields';
import PaymentMethodPicker from '../components/order/PaymentMethodPicker';
import { apiRequest, newRequestKey } from '../lib/api';
import { CART_LIMITS, useCart } from '../lib/useCart';
import { formatCents } from '../lib/money';
import { restaurant } from '../data/restaurant';
import { orderingStatus } from '../utils/hours';
import { demoCreateOrder, demoMenu } from '../lib/demoOrdering';
import { menuSections } from '../data/menu';

// Section lines as printed on the menu (e.g. Wings' description and wing flavors).
const SECTION_INFO = Object.fromEntries(menuSections.map((sec) => [sec.title, sec]));

const KEY_STORAGE = 'blu-cafe-checkout-key';
// The customer's details and update choices, remembered on this device only
// when they tick "Remember me".
const CUSTOMER_STORAGE = 'blu-cafe-customer';

function savedCustomer() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(CUSTOMER_STORAGE) || 'null');
    if (saved && typeof saved === 'object') {
      return {
        name: String(saved.name || ''),
        phone: String(saved.phone || ''),
        email: String(saved.email || ''),
        notifySms: saved.notifySms === true,
        notifyEmail: saved.notifyEmail === true,
      };
    }
  } catch {
    /* ignore */
  }
  return null;
}

function rememberCustomerLocally(values, remember) {
  try {
    if (remember) window.localStorage.setItem(CUSTOMER_STORAGE, JSON.stringify(customerPayload(values)));
    else window.localStorage.removeItem(CUSTOMER_STORAGE);
  } catch {
    /* ignore */
  }
}

/**
 * One request key per distinct checkout payload, kept in sessionStorage so a
 * refresh or retry of the same submission reuses it (server returns the same
 * order). Changing the cart or details starts a new key.
 */
function requestKeyFor(payload) {
  const body = JSON.stringify(payload);
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(KEY_STORAGE) || 'null');
    if (saved && saved.body === body) return saved.key;
  } catch {
    /* ignore */
  }
  const key = newRequestKey();
  try {
    window.sessionStorage.setItem(KEY_STORAGE, JSON.stringify({ body, key }));
  } catch {
    /* ignore */
  }
  return key;
}

/** /order (live) or /order/demo (`demo`: answered in the browser, see lib/demoOrdering). */
export default function OrderPage({ demo = false }) {
  const [menu, setMenu] = useState({ status: 'loading', items: [], enabled: false, methods: [], smsAvailable: false, error: '' });
  const [paymentMethod, setPaymentMethod] = useState('');
  const [step, setStep] = useState('menu');
  const [customer, setCustomer] = useState(() => savedCustomer() || EMPTY_CUSTOMER);
  const [rememberMe, setRememberMe] = useState(true);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const headingRef = useRef(null);
  // Open/closed is worked out in the browser and re-checked every minute;
  // the server refuses orders outside the hours too.
  // The demo is open at any hour.
  const [liveHours, setHours] = useState(() => orderingStatus());
  useEffect(() => {
    if (demo) return undefined;
    const id = window.setInterval(() => setHours(orderingStatus()), 60_000);
    return () => window.clearInterval(id);
  }, [demo]);
  const hours = demo ? { isOpen: true, message: '' } : liveHours;
  const cart = useCart(demo ? 'blu-cafe-demo-cart' : 'blu-cafe-cart', menu.items, CART_LIMITS.online);
  const limitNote = `Online orders are limited to ${CART_LIMITS.online.maxQty} of an item, ${CART_LIMITS.online.maxItems} items and ${formatCents(CART_LIMITS.online.maxTotalCents)} before tax. For a bigger order, please call ${restaurant.phone}.`;

  useEffect(() => {
    document.title = 'Menu & Online Ordering | Blu Cafe';
  }, []);

  const loadMenu = useCallback(async () => {
    setMenu((m) => ({ ...m, status: 'loading', error: '' }));
    try {
      const data = demo ? demoMenu() : await apiRequest('/api/menu');
      setMenu({ status: 'ready', items: data.items, enabled: data.onlineOrderingEnabled, methods: data.paymentMethods || [], taxRateBp: data.salesTaxRateBp || 0, taxLabel: data.salesTaxLabel || '', smsAvailable: data.smsUpdatesAvailable === true, error: '' });
      setPaymentMethod((cur) => cur || (data.paymentMethods?.length === 1 ? data.paymentMethods[0].id : ''));
    } catch (err) {
      setMenu((m) => ({ ...m, status: 'error', error: err.message }));
    }
  }, [demo]);

  useEffect(() => {
    loadMenu();
  }, [loadMenu]);

  useEffect(() => {
    headingRef.current?.focus();
  }, [step]);

  const hasDemo = menu.items.some((i) => i.isDemo);
  const canCheckout = menu.enabled && hours.isOpen && menu.methods.length > 0 && cart.lines.length > 0 && !cart.hasUnavailable && !cart.overLimit;

  async function submit(e) {
    e.preventDefault();
    setSubmitError('');
    const found = validateCustomer(customer);
    if (!paymentMethod) found.paymentMethod = 'Choose how you will pay.';
    setErrors(found);
    if (Object.keys(found).length) return;
    if (!canCheckout) return;

    const payload = {
      customer: { ...customerPayload(customer), notifySms: menu.smsAvailable && customer.notifySms },
      paymentMethod,
      items: cart.lines.map((l) => ({ menuItemId: l.id, quantity: l.quantity })),
    };
    setSubmitting(true);
    try {
      const data = demo
        ? demoCreateOrder(payload)
        : await apiRequest('/api/orders', {
          method: 'POST',
          body: { ...payload, idempotencyKey: requestKeyFor(payload) },
        });
      cart.clear();
      rememberCustomerLocally(customer, rememberMe);
      try {
        window.sessionStorage.removeItem(KEY_STORAGE);
      } catch {
        /* ignore */
      }
      window.location.assign(data.statusPath);
    } catch (err) {
      setSubmitting(false);
      setErrors(err.fields || {});
      setSubmitError(err.message);
      if (err.code === 'ordering_closed') setHours(orderingStatus());
      if (err.code === 'item_unavailable') {
        loadMenu();
        setStep('menu');
      }
    }
  }

  return (
    <section className="section order-page" aria-labelledby="order-title">
      <div className="container">
        <p className="eyebrow">Pickup only · {restaurant.address.street}, {restaurant.address.city}</p>
        <h1 id="order-title" className="section-title" tabIndex={-1} ref={headingRef}>
          {step === 'menu' ? 'Menu' : 'Checkout'}
        </h1>

        {demo && (
          <p className="notice notice-demo">
            <strong>Demo:</strong> try the full ordering flow. Nothing is sent to the restaurant and no payment is
            taken.
          </p>
        )}
        {hasDemo && (
          <p className="notice notice-demo">
            <strong>Preview:</strong> these are demonstration items and prices, not the Blu Cafe menu. They need
            restaurant approval before going live.
          </p>
        )}
        {menu.status === 'ready' && !menu.enabled && (
          <p className="notice">
            Online ordering is not open yet. To order now, call{' '}
            <a href={restaurant.phoneHref}>{restaurant.phone}</a>.
          </p>
        )}

        {menu.status === 'ready' && menu.enabled && !hours.isOpen && (
          <p className="notice notice-closed" role="status">
            <strong>{hours.message}</strong> You can look through the menu now. Questions? Call{' '}
            <a href={restaurant.phoneHref}>{restaurant.phone}</a>.
          </p>
        )}

        {menu.status === 'loading' && <p className="order-loading" role="status">Loading the menu…</p>}
        {menu.status === 'error' && (
          <div className="notice notice-error" role="alert">
            <p>{menu.error}</p>
            <button type="button" className="btn btn-outline" onClick={loadMenu}>Try again</button>
          </div>
        )}

        {menu.status === 'ready' && (
          <div className="order-layout">
            {step === 'menu' ? (
              <div className="order-menu-groups">
                {groupByCategory(menu.items).map((group) => (
                  <section key={group.name} className="order-menu-group" aria-label={group.name}>
                    <h2 className="order-menu-group-title">{group.name}</h2>
                    {SECTION_INFO[group.name]?.subtitle && <p className="order-menu-group-sub">{SECTION_INFO[group.name].subtitle}</p>}
                    {SECTION_INFO[group.name]?.flavors && (
                      <p className="menu-flavors"><strong>Wing flavors</strong>{SECTION_INFO[group.name].flavors.join(' · ')}</p>
                    )}
                    <ul className="order-menu">
                      {group.items.map((item) => (
                        <MenuItemCard
                          key={item.id}
                          item={item}
                          orderingOpen={menu.enabled && hours.isOpen}
                          quantityInCart={cart.lines.find((l) => l.id === item.id)?.quantity || 0}
                          onAdd={cart.add}
                        />
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            ) : (
              <form className="checkout" onSubmit={submit} noValidate>
                <h2 className="checkout-title">Your details</h2>
                <p className="checkout-help">We use these only to reach you about this order.</p>
                <CustomerFields values={customer} onChange={setCustomer} errors={errors} smsAvailable={menu.smsAvailable} />
                <label className="check remember-me">
                  <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
                  <span>Remember my details on this device</span>
                </label>
                <PaymentMethodPicker methods={menu.methods} value={paymentMethod} onChange={setPaymentMethod} error={errors.paymentMethod} />
                <p className="checkout-pay-note">
                  After you place the order you'll see the exact amount and who to pay.
                </p>
                {errors.items && <p className="field-error" role="alert">{errors.items}</p>}
                {submitError && <p className="notice notice-error" role="alert">{submitError}</p>}
                <div className="btn-row">
                  <button type="submit" className="btn btn-primary btn-lg" disabled={submitting || !canCheckout}>
                    {submitting ? 'Placing order…' : 'Place order'}
                  </button>
                  <button type="button" className="btn btn-outline btn-lg" onClick={() => setStep('menu')} disabled={submitting}>
                    Back to menu
                  </button>
                </div>
              </form>
            )}

            <CartPanel cart={cart} limitNote={limitNote} taxRateBp={menu.taxRateBp} taxLabel={menu.taxLabel}>
              {step === 'menu' && (
                <button
                  type="button"
                  className="btn btn-primary btn-block"
                  onClick={() => setStep('checkout')}
                  disabled={!canCheckout}
                >
                  Continue to checkout
                </button>
              )}
              {cart.hasUnavailable && (
                <p className="field-error">Remove unavailable items to continue.</p>
              )}
              <p className="cart-note cart-limits">{limitNote}</p>
            </CartPanel>
          </div>
        )}
      </div>
    </section>
  );
}
