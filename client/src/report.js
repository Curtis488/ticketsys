import { TYPE_LABELS, formatPrice } from './util.js';

// Report times are Ghana wall-clock times such as "2026-12-17T13:00:00". Reading and showing them as UTC
// keeps them unchanged, whatever time zone this device is in.
const show = (time, options) => new Date(`${time}Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', ...options });
const hourRange = (time) => `${time.slice(11, 16)}–${String((Number(time.slice(11, 13)) + 1) % 24).padStart(2, '0')}:00`;

export function periodLabel({ period, from, lastDay }) {
  if (period === 'day') return show(from, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  if (period === 'month') return show(from, { month: 'long', year: 'numeric' });
  if (period === 'year') return from.slice(0, 4);
  const day = { day: 'numeric', month: 'short' };
  return `${show(from, day)} – ${show(lastDay, { ...day, year: 'numeric' })}`;
}

// Short names go under the chart, long ones in its tooltip, table and the analysis.
export const shortLabel = (period, start) =>
  ({
    day: () => start.slice(11, 16),
    week: () => show(start, { weekday: 'short' }),
    month: () => String(Number(start.slice(8, 10))),
    year: () => show(start, { month: 'short' }),
  })[period]();

export const longLabel = (period, start) =>
  period === 'day'
    ? hourRange(start)
    : show(start, period === 'year' ? { month: 'long' } : { weekday: 'long', day: 'numeric', month: 'long' });

const percent = (part, whole) => `${Math.round((part / whole) * 100)}%`;
const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// The single highest entry, or null when several share the top spot.
function clearWinner(list, key) {
  const [first, second] = [...list].sort((a, b) => b[key] - a[key]);
  return first && first[key] > (second?.[key] ?? 0) ? first : null;
}

// Plain sentences about a period with at least one completed order.
export function analyse({ period, inProgress, orders, revenue, cancelled, previous, types, buckets, dishes }) {
  const lines = [];

  const before = inProgress ? `the same point in the previous ${period}` : `the previous ${period}`;
  if (!previous.revenue) lines.push(`There were no sales by ${before} to compare with.`);
  else if (previous.revenue === revenue) lines.push(`Sales are the same as ${before}.`);
  else {
    const change = revenue - previous.revenue;
    lines.push(
      `Sales are ${change > 0 ? 'up' : 'down'} ${percent(Math.abs(change), previous.revenue)} on ${before} (${formatPrice(previous.revenue)}).`
    );
  }

  const busiest = orders > 1 && clearWinner(buckets, 'orders');
  if (busiest) {
    const unit = { day: 'hour', year: 'month' }[period] ?? 'day';
    lines.push(`The busiest ${unit} was ${longLabel(period, busiest.start)}, with ${count(busiest.orders, 'completed order')}.`);
  }

  const portions = dishes.reduce((sum, d) => sum + d.quantity, 0);
  const favourite = clearWinner(dishes, 'quantity');
  if (favourite) {
    lines.push(`${favourite.name} was bought the most: ${count(favourite.quantity, 'portion')}, ${percent(favourite.quantity, portions)} of all food and drinks sold.`);
  }
  const earner = clearWinner(dishes, 'revenue');
  if (earner && earner !== favourite) lines.push(`${earner.name} brought in the most money: ${formatPrice(earner.revenue)}.`);

  const type = clearWinner(types, 'orders');
  if (type) lines.push(`${TYPE_LABELS[type.type]} was the most common order type, with ${percent(type.orders, orders)} of orders.`);

  const unsold = dishes.filter((d) => !d.quantity && d.available).length;
  if (unsold) lines.push(`${count(unsold, 'available dish').replace('dishs', 'dishes')} had no sales. Consider promoting ${unsold === 1 ? 'it' : 'them'}.`);

  if (cancelled) lines.push(`${percent(cancelled, orders + cancelled)} of finished orders were cancelled (${cancelled}).`);
  return lines;
}
