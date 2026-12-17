import { useState } from 'react';
import { api } from '../api.js';
import { CATEGORY_LABELS, formatPrice } from '../util.js';

// `items` is [{ dishId, quantity }]; quantity can be '' while someone is typing.
export const EMPTY_ORDER = { type: 'dine_in', customer: '', phone: '', location: '', notes: '', items: [] };

const MAX_QUANTITY = 99;

export default function NewOrder({ dishes, draft, setDraft, reloadDishes, onViewOrders }) {
  const [category, setCategory] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState(null);

  const byId = new Map(dishes.map((d) => [d.id, d]));
  const quantityOf = (dishId) => draft.items.find((i) => i.dishId === dishId)?.quantity;
  const total = draft.items.reduce((sum, i) => sum + byId.get(i.dishId).price * Number(i.quantity), 0);

  const change = (fields) => {
    setCreated(null);
    setError('');
    setDraft((d) => ({ ...d, ...fields }));
  };
  const setItems = (update) => {
    change({});
    setDraft((d) => ({ ...d, items: update(d.items) }));
  };

  const removeDish = (dishId) => setItems((items) => items.filter((i) => i.dishId !== dishId));
  const setQuantity = (dishId, quantity) =>
    setItems((items) => items.map((i) => (i.dishId === dishId ? { ...i, quantity } : i)));

  function selectDish(dishId) {
    if (quantityOf(dishId) === undefined) {
      setItems((items) => [...items, { dishId, quantity: 1 }]);
    } else {
      document.getElementById(`quantity-${dishId}`)?.select();
    }
  }

  function typeQuantity(dishId, text) {
    const digits = text.replace(/\D/g, '').slice(0, 2);
    setQuantity(dishId, digits === '' ? '' : Number(digits));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      setCreated(await api.createOrder(draft));
      setDraft(EMPTY_ORDER);
    } catch (err) {
      setError(err.message);
      reloadDishes(); // a dish may just have sold out
    } finally {
      setSaving(false);
    }
  }

  const categories = Object.keys(CATEGORY_LABELS).filter((c) => dishes.some((d) => d.category === c));

  return (
    <div className="new-order">
      <section aria-label="Dishes">
        <div className="tabs">
          {['', ...categories].map((c) => (
            <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)}>
              {CATEGORY_LABELS[c] || 'All'}
            </button>
          ))}
        </div>

        {categories.filter((c) => !category || c === category).map((c) => (
          <div key={c}>
            <h2>{CATEGORY_LABELS[c]}</h2>
            <div className="dishes">
              {dishes.filter((d) => d.category === c).map((d) => {
                const quantity = quantityOf(d.id);
                return (
                  <button
                    key={d.id}
                    type="button"
                    className="dish"
                    aria-pressed={quantity !== undefined}
                    disabled={!d.available}
                    onClick={() => selectDish(d.id)}
                  >
                    <span className="dish-name">{d.name}</span>
                    {d.description && <span className="muted">{d.description}</span>}
                    <span className="dish-foot">
                      <span>{formatPrice(d.price)}</span>
                      {!d.available && <span className="sold-out">Sold out</span>}
                      {quantity > 0 && <span className="count">× {quantity}</span>}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </section>

      <form className="card cart" onSubmit={handleSubmit}>
        <h2>Order ticket</h2>

        {created && (
          <div className="success" role="status">
            <strong>Ticket #{created.id} created</strong>
            <span>{created.customer} · {formatPrice(created.total)}</span>
            <button type="button" onClick={onViewOrders}>View orders</button>
          </div>
        )}

        {draft.items.length === 0 ? (
          <p className="muted">Select a dish to add it, then set the quantity here.</p>
        ) : (
          <ul className="cart-items">
            {draft.items.map(({ dishId, quantity }) => {
              const dish = byId.get(dishId);
              return (
                <li key={dishId}>
                  <div className="cart-line">
                    <span className="dish-name">{dish.name}</span>
                    <span>{formatPrice(dish.price * Number(quantity))}</span>
                  </div>
                  {!dish.available && <p className="error">Sold out. Remove it to continue.</p>}
                  <div className="cart-line">
                    <div className="stepper">
                      <button
                        type="button"
                        aria-label={`One less ${dish.name}`}
                        disabled={quantity <= 1}
                        onClick={() => setQuantity(dishId, quantity - 1)}
                      >
                        −
                      </button>
                      <input
                        id={`quantity-${dishId}`}
                        aria-label={`Quantity of ${dish.name}`}
                        inputMode="numeric"
                        required
                        pattern="[1-9][0-9]?"
                        title="A quantity from 1 to 99"
                        value={quantity}
                        autoFocus
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => typeQuantity(dishId, e.target.value)}
                      />
                      <button
                        type="button"
                        aria-label={`One more ${dish.name}`}
                        disabled={quantity >= MAX_QUANTITY}
                        onClick={() => setQuantity(dishId, Number(quantity) + 1)}
                      >
                        +
                      </button>
                    </div>
                    <button type="button" className="link" onClick={() => removeDish(dishId)}>
                      Remove
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <div className="tabs" role="group" aria-label="Order type">
          <button type="button" aria-pressed={draft.type === 'dine_in'} onClick={() => change({ type: 'dine_in' })}>
            Dine in
          </button>
          <button type="button" aria-pressed={draft.type === 'takeaway'} onClick={() => change({ type: 'takeaway' })}>
            Takeaway/Delivery
          </button>
        </div>
        <label>
          {draft.type === 'dine_in' ? 'Table' : 'Customer name'}
          <input
            value={draft.customer}
            required
            maxLength={100}
            placeholder={draft.type === 'dine_in' ? 'e.g. Table 4' : 'e.g. Ama'}
            onChange={(e) => change({ customer: e.target.value })}
          />
        </label>
        {draft.type === 'takeaway' && (
          <>
            <label>
              Phone number
              <input
                type="tel"
                value={draft.phone}
                required
                maxLength={30}
                autoComplete="tel"
                placeholder="e.g. 024 123 4567"
                onChange={(e) => change({ phone: e.target.value })}
              />
            </label>
            <label>
              Location
              <input
                value={draft.location}
                required
                maxLength={200}
                autoComplete="street-address"
                placeholder="e.g. Osu, near the post office"
                onChange={(e) => change({ location: e.target.value })}
              />
            </label>
          </>
        )}
        <label>
          Notes for the kitchen
          <textarea
            value={draft.notes}
            rows={2}
            maxLength={500}
            placeholder="e.g. less pepper, shito on the side"
            onChange={(e) => change({ notes: e.target.value })}
          />
        </label>

        {error && <p className="error" role="alert">{error}</p>}
        <div className="cart-line total">
          <span>Total</span>
          <span>{formatPrice(total)}</span>
        </div>
        <button type="submit" className="primary" disabled={saving || draft.items.length === 0}>
          {saving ? 'Creating…' : 'Create ticket'}
        </button>
      </form>
    </div>
  );
}
