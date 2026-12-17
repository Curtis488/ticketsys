import { useState } from 'react';
import { CATEGORY_LABELS, formatPrice } from '../util.js';
import { orderTotal } from '../useDraft.js';
import PageHead from './PageHead.jsx';
import QuantityStepper from './QuantityStepper.jsx';

// The menu: choose dishes and how many. The rest of the order is filled in on the ticket page.
export default function NewOrder({ dishes, order, onViewTicket }) {
  const [category, setCategory] = useState('');
  const { draft, itemCount, setQuantity } = order;
  const quantities = new Map(draft.items.map((i) => [i.dishId, i.quantity]));
  const categories = Object.keys(CATEGORY_LABELS).filter((c) => dishes.some((d) => d.category === c));

  return (
    <section aria-label="Dishes">
      <PageHead title="New order" text="Select dishes from the menu, then review your ticket." />
      <div className="tabs categories">
        {['', ...categories].map((c) => (
          <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)}>
            {CATEGORY_LABELS[c] || 'All'}
          </button>
        ))}
      </div>

      {categories.filter((c) => !category || c === category).map((c) => (
        <div key={c}>
          <h3 className="section-title">{CATEGORY_LABELS[c]}</h3>
          {c === 'extras' && (
            <p className="muted section-note">
              Add more to your food. If you order several dishes, say which one it goes with in the notes on your ticket.
            </p>
          )}
          <div className="dishes">
            {dishes.filter((d) => d.category === c).map((d) => {
              const quantity = quantities.get(d.id);
              const selected = quantity !== undefined;
              return (
                <div key={d.id} className={`dish${selected ? ' selected' : ''}`}>
                  <button
                    type="button"
                    className="dish-main"
                    aria-pressed={selected}
                    disabled={!d.available}
                    onClick={() => !selected && setQuantity(d.id, 1)}
                  >
                    <span className="dish-name">{d.name}</span>
                    {d.description && <span className="muted">{d.description}</span>}
                    <span className="dish-foot">
                      <span className="amount">{formatPrice(d.price)}</span>
                      {!d.available && <span className="sold-out">Sold out</span>}
                    </span>
                  </button>
                  {selected && (
                    <QuantityStepper name={d.name} quantity={quantity} onChange={(q) => setQuantity(d.id, q)} />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}

      {draft.items.length > 0 && (
        <button type="button" className="primary ticket-bar" onClick={onViewTicket}>
          <span>View ticket ({itemCount})</span>
          <span>{formatPrice(orderTotal(draft.items, dishes))}</span>
        </button>
      )}
    </section>
  );
}
