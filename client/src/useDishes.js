import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';

// Loads the menu, and again whenever `page` changes, to pick up changes made on another device.
export function useDishes(page) {
  const [dishes, setDishes] = useState(null);
  const [error, setError] = useState('');

  const reload = useCallback(
    () =>
      api.dishes().then(
        (list) => {
          setDishes(list);
          setError('');
        },
        (err) => setError(`Could not load the menu: ${err.message}`)
      ),
    []
  );

  useEffect(() => {
    reload();
  }, [reload, page]);

  return { dishes, error, reload };
}
