import { STATUS_LABELS, formatPrice } from '../util.js';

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
  status !== 'cancelled' || confirm(`Cancel ticket #${order.id} for ${order.customer}?`);

export default function Ticket({ order, time, showStatus, isAdmin, onMove }) {
  const next = isAdmin && NEXT[order.status];
  const back = isAdmin && BACK[order.status];
  // Clients can cancel only until the kitchen starts.
  const canCancel = isAdmin ? Boolean(next) : order.status === 'new';

  return (
    <article className={`card ticket ${order.status}`}>
      <div className="cart-line">
        <h3>#{order.id} {order.customer}</h3>
        <span className="muted">{time}</span>
      </div>
      <div className="muted">
        {order.type === 'dine_in' ? 'Dine in' : 'Takeaway/Delivery'}
        {showStatus && <> · <strong className="status">{STATUS_LABELS[order.status]}</strong></>}
        {isAdmin && order.clientName && ` · ordered by ${order.clientName}`}
      </div>
      {(order.phone || order.location) && (
        <div className="contact">
          {order.phone && <div>Phone: <a href={`tel:${order.phone.replace(/[^\d+]/g, '')}`}>{order.phone}</a></div>}
          {order.location && <div>Location: {order.location}</div>}
        </div>
      )}
      <ul>
        {order.items.map((i) => (
          <li key={i.dishId}><strong>{i.quantity} ×</strong> {i.name}</li>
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
        {canCancel && (
          <button type="button" className="danger" onClick={() => onMove(order, 'cancelled')}>Cancel</button>
        )}
      </div>
    </article>
  );
}
