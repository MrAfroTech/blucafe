import { useCallback, useEffect, useState } from 'react';
import OrderLines from '../components/order/OrderLines';
import PaymentStatus from '../components/order/PaymentStatus';
import PaymentInstructions from '../components/order/PaymentInstructions';
import { apiRequest } from '../lib/api';
import { restaurant } from '../data/restaurant';
import { demoOrder, demoStaffAction } from '../lib/demoOrdering';

const REFRESH_MS = 30_000;

/**
 * /order/status/<ref> — read-only view of one order for the customer.
 * `demo` (/order/demo/status/<id>): a demo order kept in this browser, plus
 * buttons that stand in for what staff do from /staff.
 */
export default function OrderStatusPage({ statusRef, demo = false }) {
  const [state, setState] = useState({ status: 'loading', order: null, error: '' });
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    document.title = 'Your order | Blu Cafe';
  }, []);

  const load = useCallback(async () => {
    setChecking(true);
    try {
      const data = demo ? { order: demoOrder(statusRef) } : await apiRequest('/api/order-status', { method: 'POST', body: { ref: statusRef } });
      setState({ status: 'ready', order: data.order, error: '' });
    } catch (err) {
      setState((s) => ({ status: s.order ? 'ready' : 'error', order: s.order, error: err.message }));
    } finally {
      setChecking(false);
    }
  }, [statusRef, demo]);

  useEffect(() => {
    load();
  }, [load]);

  const awaiting = state.order && ['pending', 'manual_review'].includes(state.order.paymentStatus) && state.order.orderStatus === 'open';
  const watching = Boolean(state.order && state.order.orderStatus === 'open' && !state.order.readyAt);

  // Keep checking while payment is outstanding (e.g. after returning from Cash App or the bank app).
  useEffect(() => {
    // Keep checking while the order is open and not yet ready for pickup.
    if (!watching) return undefined;
    const id = window.setInterval(load, REFRESH_MS);
    return () => window.clearInterval(id);
  }, [watching, load]);

  const { order } = state;

  return (
    <section className="section order-status" aria-labelledby="status-title">
      <div className="container order-status-inner">
        <p className="eyebrow">Your order</p>
        {state.status === 'loading' && <p role="status">Loading your order…</p>}
        {state.status === 'error' && (
          <>
            <h1 id="status-title" className="section-title">Order not found</h1>
            <p className="notice notice-error" role="alert">{state.error}</p>
            <p>Questions? Call <a href={restaurant.phoneHref}>{restaurant.phone}</a>.</p>
          </>
        )}
        {order && (
          <>
            <h1 id="status-title" className="section-title">Order {order.orderNumber}</h1>
            <p className="order-status-thanks">Thanks, {order.customerFirstName}. Keep this page bookmarked to check your order.</p>
            <PaymentStatus status={order.paymentStatus} orderStatus={order.orderStatus} />
            {order.readyAt && order.orderStatus === 'open' && (
              <p className="notice notice-ready" role="status">
                <strong>Your order is ready for pickup!</strong> Come to {restaurant.name} at {restaurant.address.street},{' '}
                {restaurant.address.city}.
              </p>
            )}
            {order.loyalty && (
              <div className={`loyalty-card${order.loyalty.available > 0 ? ' is-ready' : ''}`}>
                <p className="loyalty-title">{restaurant.name} Rewards</p>
                {order.loyalty.available > 0 ? (
                  <p>🎁 You’ve earned <strong>{order.loyalty.reward}</strong>! Ask for it at the counter on your next order.</p>
                ) : (
                  <>
                    <p>
                      {order.loyalty.progress} of {order.loyalty.required} paid orders toward <strong>{order.loyalty.reward}</strong>.
                    </p>
                    <div className="loyalty-dots" aria-hidden="true">
                      {Array.from({ length: order.loyalty.required }, (_, i) => (
                        <span key={i} className={i < order.loyalty.progress ? 'is-on' : undefined} />
                      ))}
                    </div>
                  </>
                )}
                <p className="loyalty-note">Every paid order counts once it’s confirmed. Rewards are tied to your phone number.</p>
              </div>
            )}
            {awaiting && (
              <p className="notice">
                Paid already? Your order stays “awaiting payment confirmation” until our staff find your payment in
                our Cash App or Zelle account. You don’t need to send a screenshot. This page checks for updates automatically.
              </p>
            )}
            {order.paymentInstructions && (
              <PaymentInstructions
                instructions={order.paymentInstructions}
                zelleRequest={order.zelleRequest}
                onRequestZelle={async () => {
                  const data = await apiRequest('/api/order-status', { method: 'POST', body: { ref: statusRef, action: 'request_zelle' } });
                  setState({ status: 'ready', order: data.order, error: '' });
                }}
              />
            )}
            <h2 className="order-status-sub">Items</h2>
            <OrderLines order={order} />
            {order.pricingNote && <p className="order-status-note">{order.pricingNote}</p>}
            {state.error && <p className="field-error" role="alert">{state.error}</p>}
            {demo && (
              <div className="notice notice-demo demo-staff">
                <p><strong>Demo — what the restaurant does next.</strong> In the live system staff do these from the staff screen, and the customer gets a text or email at each step.</p>
                <div className="btn-row">
                  {order.orderStatus === 'open' && order.paymentStatus !== 'paid' && (
                    <button type="button" className="btn btn-primary" onClick={() => setState({ status: 'ready', order: demoStaffAction(statusRef, 'confirm_payment'), error: '' })}>
                      Staff: confirm payment received
                    </button>
                  )}
                  {order.orderStatus === 'open' && order.paymentStatus === 'paid' && !order.readyAt && (
                    <button type="button" className="btn btn-primary" onClick={() => setState({ status: 'ready', order: demoStaffAction(statusRef, 'mark_ready'), error: '' })}>
                      Staff: mark ready for pickup
                    </button>
                  )}
                  {order.orderStatus === 'open' && order.readyAt && (
                    <button type="button" className="btn btn-primary" onClick={() => setState({ status: 'ready', order: demoStaffAction(statusRef, 'complete'), error: '' })}>
                      Staff: picked up — complete order
                    </button>
                  )}
                  <a className="btn btn-outline" href="/order/demo">Start another demo order</a>
                </div>
              </div>
            )}
            <div className="btn-row">
              <button type="button" className="btn btn-outline" onClick={load} disabled={checking}>
                {checking ? 'Checking…' : 'Check status'}
              </button>
              <a className="btn btn-outline" href={restaurant.phoneHref}>Call {restaurant.phone}</a>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
