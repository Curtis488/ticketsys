import { useState } from 'react';
import { api } from '../api.js';
import { formatPrice, orderNumber } from '../util.js';
import { orderTotal } from '../useDraft.js';
import QuantityStepper from './QuantityStepper.jsx';
import ReceiptButton from './Receipt.jsx';

// The ticket page: check the dishes, say how the order is served, and send it.
export default function OrderTicket({ dishes, order, reloadDishes, onViewMenu, onViewOrders }) {
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState(null);
  const { draft, change, clear, setQuantity } = order;
  const byId = new Map(dishes.map((d) => [d.id, d]));
  const isDineIn = draft.type === 'dine_in';

  const text = (name) => ({
    value: draft[name],
    onChange: (e) => change({ [name]: e.target.value }),
  });

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      setCreated(await api.createOrder(draft));
      clear();
    } catch (err) {
      setError(err.message);
      reloadDishes(); // a dish may just have sold out
    } finally {
      setSaving(false);
    }
  }

  if (created) {
    return (
      <section className="card cart" role="status">
        <h2>Order #{orderNumber(created.id)} created</h2>
        <p>Your order is with the kitchen. {created.customer} · {formatPrice(created.total)}</p>
        <button type="button" className="primary" onClick={onViewOrders}>Follow my order</button>
        <ReceiptButton order={created} />
        <button type="button" onClick={onViewMenu}>Order something else</button>
      </section>
    );
  }

  return (
    <form className="card cart" onSubmit={handleSubmit}>
      <div className="cart-line">
        <h2>Order ticket</h2>
        <button type="button" onClick={onViewMenu}>Add dishes</button>
      </div>

      {draft.items.length === 0 ? (
        <p className="muted">No dishes yet. Choose some from the menu and they appear here.</p>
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
                  <QuantityStepper name={dish.name} quantity={quantity} onChange={(q) => setQuantity(dishId, q)} />
                  <button type="button" className="link" onClick={() => setQuantity(dishId, 0)}>Remove</button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="tabs" role="group" aria-label="Order type">
        <button type="button" aria-pressed={isDineIn} onClick={() => change({ type: 'dine_in' })}>Dine in</button>
        <button type="button" aria-pressed={!isDineIn} onClick={() => isDineIn && change({ type: 'takeaway' })}>
          Takeaway/Delivery
        </button>
      </div>
      {!isDineIn && (
        <label>
          Takeaway or delivery
          <select {...text('type')}>
            <option value="takeaway">Takeaway – I&apos;ll pick it up</option>
            <option value="delivery">Delivery – bring it to me</option>
          </select>
        </label>
      )}
      <label>
        {isDineIn ? 'Table' : 'Customer name'}
        <input {...text('customer')} required maxLength={100} placeholder={isDineIn ? 'e.g. Table 4' : 'e.g. Ama'} />
      </label>
      {draft.type === 'delivery' && (
        <>
          <label>
            Phone number
            <input
              {...text('phone')}
              type="tel"
              required
              maxLength={30}
              autoComplete="tel"
              placeholder="e.g. 024 123 4567"
            />
          </label>
          <label>
            Location
            <input
              {...text('location')}
              required
              maxLength={200}
              autoComplete="street-address"
              placeholder="e.g. Osu, near the post office"
            />
          </label>
        </>
      )}
      <label>
        Notes for the kitchen
        <textarea {...text('notes')} rows={2} maxLength={500} placeholder="e.g. less pepper, shito on the side" />
      </label>

      {error && <p className="error" role="alert">{error}</p>}
      <div className="cart-line total">
        <span>Total</span>
        <span>{formatPrice(orderTotal(draft.items, dishes))}</span>
      </div>
      <button type="submit" className="primary" disabled={saving || draft.items.length === 0}>
        {saving ? 'Creating…' : 'Create ticket'}
      </button>
    </form>
  );
}
