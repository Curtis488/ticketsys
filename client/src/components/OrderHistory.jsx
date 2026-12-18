import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import { playSound } from '../sound.js';
import { formatDateTime, orderNumber } from '../util.js';
import PageHead from './PageHead.jsx';
import PeriodPicker, { CURRENT_DAY } from './PeriodPicker.jsx';
import { Button } from './ui/button.jsx';
import Ticket, { confirmMove } from './Ticket.jsx';

const REFRESH_MS = 5000;

// The admin looks at one day, week, month or year at a time; clients see all their orders.
export default function OrderHistory({ title, isAdmin }) {
  const [view, setView] = useState(isAdmin ? CURRENT_DAY : undefined);
  const [period, setPeriod] = useState(null); // the dates and number of orders of the period shown
  const [orders, setOrders] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const currentView = useRef(view);
  currentView.current = view;

  // Refreshes the newest page regularly, keeping any older orders already loaded below it.
  useEffect(() => {
    let cancelled = false;
    let shownFrom; // the start of the period on screen; undefined before the first answer
    async function load() {
      try {
        const { orders: newest, hasMore: more, ...info } = await api.orderHistory(view);
        if (cancelled) return;
        // Start afresh for another period, including when today turns into tomorrow.
        const isNew = shownFrom !== (info.from ?? null);
        shownFrom = info.from ?? null;
        const oldest = newest.at(-1)?.id ?? 0;
        setOrders((shown) => (isNew ? newest : [...newest, ...shown.filter((o) => o.id < oldest)]));
        if (isNew) setHasMore(more);
        if (view) setPeriod(info);
        setError('');
      } catch (err) {
        if (!cancelled) setError(`Could not load orders: ${err.message}`);
      }
    }
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [view]);

  async function loadOlder() {
    setLoading(true);
    setError('');
    try {
      const last = orders.at(-1).id;
      const page = await api.orderHistory(view && { period: period.period, date: period.from.slice(0, 10) }, last);
      if (currentView.current !== view) return; // another period was chosen meanwhile
      setOrders((shown) => [...shown, ...page.orders]);
      setHasMore(page.hasMore);
    } catch (err) {
      setError(`Could not load older orders: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }

  async function move(order, status) {
    if (!confirmMove(order, status)) return;
    setError('');
    try {
      const updated = await api.setOrderStatus(order.id, status);
      if (status === 'completed') playSound('completed'); // only the admin can complete orders
      setOrders((shown) => shown.map((o) => (o.id === updated.id ? updated : o)));
    } catch (err) {
      setError(`Could not update order #${orderNumber(order.id)}: ${err.message}`);
    }
  }

  return (
    <>
      <PageHead
        title={title}
        text={isAdmin ? 'Orders by the day they were made, newest first.' : 'Your orders, newest first. The status updates by itself.'}
      />
      {view && (
        <div className="mb-4 grid gap-3">
          <PeriodPicker view={view} shown={period} onChange={setView} />
          {period?.count > 0 && <p className="muted" role="status">{period.count} {period.count === 1 ? 'order' : 'orders'}</p>}
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      {orders?.length === 0 && (
        <p className="muted rounded-xl border border-dashed border-input py-10 text-center">
          {period ? `No orders ${period.period === 'day' ? 'on' : 'in'} this ${period.period}.` : 'No orders yet.'}
        </p>
      )}
      {orders?.length > 0 && (
        <div className="history">
          {orders.map((o) => (
            <Ticket key={o.id} order={o} time={formatDateTime(o.createdAt)} showStatus isAdmin={isAdmin} onMove={move} />
          ))}
        </div>
      )}
      {hasMore && (
        <Button variant="outline" className="mx-auto mt-5 flex" disabled={loading} onClick={loadOlder}>
          {loading ? 'Loading…' : 'Show older orders'}
        </Button>
      )}
    </>
  );
}
