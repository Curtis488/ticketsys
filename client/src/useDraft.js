import { useState } from 'react';

// `items` is [{ dishId, quantity }]; quantity can be '' while someone is typing.
const EMPTY_ORDER = { type: 'dine_in', customer: '', phone: '', location: '', notes: '', items: [] };

// The order being put together, shared by the menu and ticket pages.
export function useDraft() {
  const [draft, setDraft] = useState(EMPTY_ORDER);

  return {
    draft,
    itemCount: draft.items.reduce((sum, i) => sum + Number(i.quantity), 0),
    change: (fields) => setDraft((d) => ({ ...d, ...fields })),
    clear: () => setDraft(EMPTY_ORDER),
    // Adds the dish if it isn't on the ticket yet; 0 takes it off.
    setQuantity: (dishId, quantity) =>
      setDraft((d) => {
        let items;
        if (quantity === 0) items = d.items.filter((i) => i.dishId !== dishId);
        else if (d.items.some((i) => i.dishId === dishId)) {
          items = d.items.map((i) => (i.dishId === dishId ? { ...i, quantity } : i));
        } else items = [...d.items, { dishId, quantity }];
        return { ...d, items };
      }),
  };
}

export const orderTotal = (items, dishes) => {
  const prices = new Map(dishes.map((d) => [d.id, d.price]));
  return items.reduce((sum, i) => sum + prices.get(i.dishId) * Number(i.quantity), 0);
};
