import { Armchair, Bike, Check, ChefHat, CircleCheck, ClipboardList, PackageCheck, ShoppingBag } from 'lucide-react';
import { cn } from '../lib/utils.js';
import { RESTAURANT, STATUS_LABELS, TYPE_LABELS, formatPrice, orderDetails, orderNumber } from '../util.js';
import ReceiptButton from './Receipt.jsx';
import { Badge } from './ui/badge.jsx';
import { Button } from './ui/button.jsx';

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
const TYPE_ICONS = { dine_in: Armchair, takeaway: ShoppingBag, delivery: Bike };
const STEPS = { new: ClipboardList, preparing: ChefHat, ready: PackageCheck, completed: CircleCheck };

// Asks first when cancelling. Returns whether to go ahead.
export const confirmMove = (order, status) =>
  status !== 'cancelled' || confirm(`Cancel order #${orderNumber(order.id)} for ${order.customer}?`);

const PhoneLink = ({ number }) => <a href={`tel:${number.replace(/[^\d+]/g, '')}`}>{number}</a>;

export default function Ticket({ order, time, showStatus, isAdmin, onMove }) {
  const next = isAdmin && NEXT[order.status];
  const back = isAdmin && BACK[order.status];
  // Clients can cancel only until the kitchen starts.
  const canCancel = isAdmin ? Boolean(next) : order.status === 'new';
  const TypeIcon = TYPE_ICONS[order.type];

  return (
    <article className={`card ticket ${order.status}`}>
      <div className="cart-line">
        <h3 className="font-serif text-xl">Order #{orderNumber(order.id)}</h3>
        <span className="muted">{time}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {showStatus && <Badge variant={order.status} className="status">{STATUS_LABELS[order.status]}</Badge>}
        <Badge><TypeIcon aria-hidden="true" />{TYPE_LABELS[order.type]}</Badge>
      </div>
      {!isAdmin && order.status !== 'cancelled' && <Progress status={order.status} />}
      <dl className="details">
        {orderDetails(order).map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd>{label === 'Phone' ? <PhoneLink number={value} /> : value}</dd></div>
        ))}
        {order.type === 'delivery' && (
          <div><dt>Restaurant</dt><dd><PhoneLink number={RESTAURANT.phone} /></dd></div>
        )}
      </dl>
      <ul className="grid gap-1.5 border-t border-dashed pt-3 wrap-anywhere">
        {order.items.map((i) => (
          <li key={i.dishId} className="cart-line">
            <span><strong>{i.quantity} ×</strong> {i.name}</span>
            <span>{formatPrice(i.price * i.quantity)}</span>
          </li>
        ))}
      </ul>
      {order.notes && <p className="notes">{order.notes}</p>}
      <div className="cart-line total border-t border-dashed pt-3 text-lg">
        <span>Total</span>
        <span>{formatPrice(order.total)}</span>
      </div>
      <div className="actions">
        {next && <Button onClick={() => onMove(order, next[0])}>{next[1]}</Button>}
        {back && <Button variant="outline" onClick={() => onMove(order, back[0])}>{back[1]}</Button>}
        <ReceiptButton order={order} />
        {canCancel && <Button variant="destructive" onClick={() => onMove(order, 'cancelled')}>Cancel</Button>}
      </div>
    </article>
  );
}

// How far a client's order has got. The status label above it says the same in words.
function Progress({ status }) {
  const names = Object.keys(STEPS);
  const current = names.indexOf(status);
  return (
    <div className="flex py-1" aria-hidden="true">
      {names.map((name, i) => {
        const Icon = i < current ? Check : STEPS[name];
        const reached = i <= current;
        return (
          <div key={name} className="relative flex flex-1 flex-col items-center gap-1">
            {i > 0 && (
              <div className="absolute top-[17px] right-1/2 h-0.5 w-full bg-border">
                <div className={cn('h-full origin-left bg-primary-text transition-transform duration-500', !reached && 'scale-x-0')} />
              </div>
            )}
            <span
              className={cn(
                'relative z-10 grid size-9 place-items-center rounded-full border-2 transition-colors duration-500 [&_svg]:size-[18px]',
                reached ? 'border-primary bg-primary text-white' : 'bg-card text-muted-foreground',
                i === current && 'ring-4 ring-primary-soft'
              )}
            >
              <Icon />
            </span>
            <span className={cn('text-[13px]', reached ? 'font-semibold' : 'text-muted-foreground')}>{STATUS_LABELS[name]}</span>
          </div>
        );
      })}
    </div>
  );
}
