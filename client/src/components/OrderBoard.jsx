import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import { STATUS_LABELS, orderNumber, timeAgo } from '../util.js';
import PageHead from './PageHead.jsx';
import Ticket, { confirmMove } from './Ticket.jsx';

const REFRESH_MS = 5000;
const COLUMNS = ['new', 'preparing', 'ready'];

export default function OrderBoard() {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');
  const latest = useRef(0);

  // Only the most recent request may update the screen, so a slow one can't bring back old data.
  const load = useCallback(async () => {
    const request = ++latest.current;
    try {
      const list = await api.activeOrders();
      if (request !== latest.current) return;
      setOrders(list);
      setError('');
    } catch (err) {
      if (request === latest.current) setError(`Could not refresh orders: ${err.message}`);
    }
  }, []);

  // Keep refreshing so the kitchen sees new tickets without touching the screen.
  useEffect(() => {
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => {
      clearInterval(timer);
      latest.current++;
    };
  }, [load]);

  async function move(order, status) {
    if (!confirmMove(order, status)) return;
    try {
      await api.setOrderStatus(order.id, status);
      await load();
    } catch (err) {
      setError(`Could not update order #${orderNumber(order.id)}: ${err.message}`);
    }
  }

  return (
    <>
      <PageHead title="Orders" text="Orders in progress. This page updates by itself." />
      {error && <p className="error" role="alert">{error}</p>}
      {orders && (
        <div className="board">
          {COLUMNS.map((status) => {
            const column = orders.filter((o) => o.status === status);
            return (
              <section key={status} className={status}>
                <h2>{STATUS_LABELS[status]} <span className="count">{column.length}</span></h2>
                {column.length === 0 && <p className="muted">No orders</p>}
                {column.map((o) => <Ticket key={o.id} order={o} time={timeAgo(o.createdAt)} isAdmin onMove={move} />)}
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
