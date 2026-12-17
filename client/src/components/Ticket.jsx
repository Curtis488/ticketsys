import { RESTAURANT, STATUS_LABELS, TYPE_LABELS, formatPrice, orderDetails, orderNumber } from '../util.js';
import ReceiptButton from './Receipt.jsx';

const NEXT = {
  new: ['preparing', 'Start preparing'],
  preparing: ['ready', 'Mark ready'],
  ready: ['completed', 'Complete'],
};
// For undoing a wrong tap.
const BACK = {
  preparing: ['new', 'Back to new'],
  ready: ['preparing', 'Back to preparing'],
  completed: ['ready', 'Reopen'],
  cancelled: ['new', 'Reopen'],
};

// Asks first when cancelling. Returns whether to go ahead.
export const confirmMove = (order, status) =>
  status !== 'cancelled' || confirm(`Cancel order #${orderNumber(order.id)} for ${order.customer}?`);

const PhoneLink = ({ number }) => <a href={`tel:${number.replace(/[^\d+]/g, '')}`}>{number}</a>;

export default function Ticket({ order, time, showStatus, isAdmin, onMove }) {
  const next = isAdmin && NEXT[order.status];
  const back = isAdmin && BACK[order.status];
  // Clients can cancel only until the kitchen starts.
  const canCancel = isAdmin ? Boolean(next) : order.status === 'new';

  return (
    <article className={`card ticket ${order.status}`}>
      <div className="cart-line">
        <h3>Order #{orderNumber(order.id)}</h3>
        <span className="muted">{time}</span>
      </div>
      <div className="muted">
        {showStatus && <strong className={`status ${order.status}`}>{STATUS_LABELS[order.status]}</strong>}
        {TYPE_LABELS[order.type]}
      </div>
      <dl className="details">
        {orderDetails(order).map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd>{label === 'Phone' ? <PhoneLink number={value} /> : value}</dd></div>
        ))}
        {order.type === 'delivery' && (
          <div><dt>Restaurant</dt><dd><PhoneLink number={RESTAURANT.phone} /></dd></div>
        )}
      </dl>
      <ul>
        {order.items.map((i) => (
          <li key={i.dishId} className="cart-line">
            <span><strong>{i.quantity} ×</strong> {i.name}</span>
            <span>{formatPrice(i.price * i.quantity)}</span>
          </li>
        ))}
      </ul>
      {order.notes && <p className="notes">{order.notes}</p>}
      <div className="cart-line total">
        <span>Total</span>
        <span>{formatPrice(order.total)}</span>
      </div>
      <div className="actions">
        {next && (
          <button type="button" className="primary" onClick={() => onMove(order, next[0])}>{next[1]}</button>
        )}
        {back && <button type="button" onClick={() => onMove(order, back[0])}>{back[1]}</button>}
        <ReceiptButton order={order} />
        {canCancel && (
          <button type="button" className="danger" onClick={() => onMove(order, 'cancelled')}>Cancel</button>
        )}
      </div>
    </article>
  );
}
