import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { playSound } from '../sound.js';
import { formatDateTime, orderNumber } from '../util.js';
import PageHead from './PageHead.jsx';
import { Button } from './ui/button.jsx';
import Ticket, { confirmMove } from './Ticket.jsx';

const REFRESH_MS = 5000;

export default function OrderHistory({ title, isAdmin }) {
  const [orders, setOrders] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Refreshes the newest page regularly, keeping any older orders already loaded below it.
  useEffect(() => {
    let cancelled = false;
    let first = true;
    async function load() {
      try {
        const page = await api.orderHistory();
        if (cancelled) return;
        const oldest = page.orders.at(-1)?.id ?? 0;
        setOrders((shown) => [...page.orders, ...(shown ?? []).filter((o) => o.id < oldest)]);
        if (first) setHasMore(page.hasMore);
        first = false;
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
  }, []);

  async function loadOlder() {
    setLoading(true);
    setError('');
    try {
      const page = await api.orderHistory(orders.at(-1).id);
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
        text={isAdmin ? 'Every order, newest first.' : 'Your orders, newest first. The status updates by itself.'}
      />
      {error && <p className="error" role="alert">{error}</p>}
      {orders?.length === 0 && (
        <p className="muted rounded-xl border border-dashed border-input py-10 text-center">No orders yet.</p>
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
