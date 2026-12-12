import { ApiError } from './api';
import { orderRows } from '../data/orderItems';
import { estimateTaxCents } from './useCart';
import { formatCents } from './money';

/**
 * Ordering demo (/order/demo): the real order pages, answered in the browser
 * instead of by /api. Nothing is sent to the restaurant, nothing is saved in
 * the database and no payment is taken. Demo orders live in this browser's
 * localStorage only. Turned on for a build with VITE_ORDER_DEMO=true.
 *
 * Same menu, tax rate and order-number format as the real setup in the shared
 * database (clients row "blu-cafe": 6.5% tax, prefix "B").
 */
export const ORDER_DEMO = import.meta.env.VITE_ORDER_DEMO === 'true';

const STORAGE = 'blu-cafe-demo-orders';
const TAX_BP = 650;
const TAX_LABEL = 'FL sales tax 6.5% (6% state + 0.5% Orange County)';
const METHODS = [
  { id: 'cash_app', label: 'Cash App' },
  { id: 'zelle', label: 'Zelle' },
];

const ITEMS = orderRows().map((r) => ({
  id: r.slug,
  name: r.name,
  description: r.description,
  priceCents: r.cents,
  category: r.category,
  imageUrl: null,
  imageAlt: null,
  isAvailable: true,
  isDemo: false,
}));

function readOrders() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE) || '{}');
    return saved && typeof saved === 'object' ? saved : {};
  } catch {
    return {};
  }
}

function writeOrders(orders) {
  try {
    window.localStorage.setItem(STORAGE, JSON.stringify(orders));
  } catch {
    /* ignore */
  }
}

export function demoStatusPath(id) {
  return `/order/demo/status/${encodeURIComponent(id)}`;
}

/** Same shape as GET /api/menu. */
export function demoMenu() {
  return {
    restaurantName: 'Blu Cafe',
    onlineOrderingEnabled: true,
    paymentMethods: METHODS,
    salesTaxRateBp: TAX_BP,
    salesTaxLabel: TAX_LABEL,
    smsUpdatesAvailable: true,
    items: ITEMS,
  };
}

/** Same shape as POST /api/orders (validation is the checkout form's own). */
export function demoCreateOrder({ customer, paymentMethod, items }) {
  const lines = items.map(({ menuItemId, quantity }) => {
    const item = ITEMS.find((i) => i.id === menuItemId);
    if (!item) throw new ApiError('An item in your order is no longer on the menu.', { code: 'item_unavailable' });
    return { name: item.name, quantity, unitPriceCents: item.priceCents, lineTotalCents: item.priceCents * quantity };
  });
  const subtotalCents = lines.reduce((sum, l) => sum + l.lineTotalCents, 0);
  const taxCents = estimateTaxCents(subtotalCents, TAX_BP);
  const orders = readOrders();
  const id = globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID() : String(Date.now());
  orders[id] = {
    orderNumber: `B-${1001 + Object.keys(orders).length}`,
    createdAt: new Date().toISOString(),
    customerFirstName: String(customer.name || '').trim().split(/\s+/)[0] || 'there',
    items: lines,
    subtotalCents,
    taxCents,
    salesTaxLabel: TAX_LABEL,
    feesCents: 0,
    totalCents: subtotalCents + taxCents,
    pricingNote: null,
    paymentMethod,
    paymentStatus: 'pending',
    orderStatus: 'open',
    readyAt: null,
  };
  writeOrders(orders);
  return { created: true, statusPath: demoStatusPath(id), order: demoOrder(id) };
}

function instructions(order) {
  const amount = formatCents(order.totalCents);
  return {
    method: order.paymentMethod,
    amountCents: order.totalCents,
    amountDisplay: amount,
    orderNumber: order.orderNumber,
    configured: false,
    options: [],
    steps: [
      `Pay ${amount} with ${order.paymentMethod === 'zelle' ? 'Zelle' : 'Cash App'} and put ${order.orderNumber} in the payment note.`,
      'Demo: once Blu Cafe’s Cash App $Cashtag and Zelle details are added, the Pay button and payment details show here.',
      'Your order stays "awaiting payment confirmation" until our staff see your payment arrive.',
    ],
  };
}

/** Same shape as POST /api/order-status (the customer view). */
export function demoOrder(id) {
  const order = readOrders()[id];
  if (!order) throw new ApiError('We could not find that demo order on this device.', { status: 404 });
  const awaiting = order.orderStatus === 'open' && order.paymentStatus === 'pending';
  return {
    ...order,
    restaurantName: 'Blu Cafe',
    paymentInstructions: awaiting ? instructions(order) : null,
    zelleRequest: null,
    loyalty: null,
  };
}

/** What staff would do from /staff: confirm payment, then mark ready. */
export function demoStaffAction(id, action) {
  const orders = readOrders();
  const order = orders[id];
  if (!order) throw new ApiError('We could not find that demo order on this device.', { status: 404 });
  if (action === 'confirm_payment') order.paymentStatus = 'paid';
  if (action === 'mark_ready' && order.paymentStatus === 'paid') order.readyAt = new Date().toISOString();
  if (action === 'complete' && order.readyAt) order.orderStatus = 'completed';
  writeOrders(orders);
  return demoOrder(id);
}
