import { useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import { compareStages } from './orderStages.js';
import { playSound } from './sound.js';

const REFRESH_MS = 5000;

// For a client: how many of their orders became ready or completed since they last looked at My orders,
// with a sound as it happens. `viewing` is whether My orders is open.
export function useOrderUpdates(userId, viewing) {
  const [orders, setOrders] = useState(null);
  const [count, setCount] = useState(0);
  const heard = useRef(null); // null until the first load, which stays silent

  useEffect(() => {
    let cancelled = false;
    async function load() {
      let list;
      try {
        list = (await api.orderHistory()).orders;
      } catch {
        return; // the next try may work; the pages show their own errors
      }
      if (cancelled) return;
      const { changed, next } = compareStages(list, heard.current ?? {});
      if (heard.current && changed.length) {
        playSound(changed.some((o) => o.status === 'ready') ? 'ready' : 'completed');
      }
      heard.current = next;
      setOrders(list);
    }
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!orders) return;
    const key = `seen-orders-${userId}`;
    // The first time on a device, what's already there doesn't count as news.
    const seen = JSON.parse(localStorage.getItem(key)) ?? compareStages(orders, {}).next;
    const { changed, next } = compareStages(orders, seen);
    const stillSeen = Object.fromEntries(Object.entries(seen).filter(([id]) => id in next));
    localStorage.setItem(key, JSON.stringify(viewing ? next : stillSeen));
    setCount(viewing ? 0 : changed.length);
  }, [orders, viewing, userId]);

  return count;
}
