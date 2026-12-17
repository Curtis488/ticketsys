import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import { playSound } from './sound.js';
import { orderNumber } from './util.js';

const REFRESH_MS = 5000;

// For the admin: the orders in progress, kept up to date on every page, with a sound for each new one.
export function useActiveOrders() {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');
  const latest = useRef(0);
  const newestId = useRef(null); // the newest order seen so far; null until the first load

  // Only the most recent request may update the screen, so a slow one can't bring back old data.
  const load = useCallback(async () => {
    const request = ++latest.current;
    try {
      const list = await api.activeOrders();
      if (request !== latest.current) return;
      if (newestId.current !== null && list.some((o) => o.status === 'new' && o.id > newestId.current)) {
        playSound('newOrder');
      }
      newestId.current = Math.max(newestId.current ?? 0, ...list.map((o) => o.id));
      setOrders(list);
      setError('');
    } catch (err) {
      if (request === latest.current) setError(`Could not refresh orders: ${err.message}`);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => {
      clearInterval(timer);
      latest.current++;
    };
  }, [load]);

  async function setStatus(order, status) {
    try {
      await api.setOrderStatus(order.id, status);
      if (status === 'completed') playSound('completed');
      await load();
    } catch (err) {
      setError(`Could not update order #${orderNumber(order.id)}: ${err.message}`);
    }
  }

  return { orders, error, setStatus, newCount: orders?.filter((o) => o.status === 'new').length ?? 0 };
}
