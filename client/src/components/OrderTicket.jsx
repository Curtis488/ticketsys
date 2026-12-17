import { useState } from 'react';
import { Armchair, CircleCheck, Plus, ShoppingBag } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { api } from '../api.js';
import { formatPrice, orderNumber } from '../util.js';
import { orderTotal } from '../useDraft.js';
import QuantityStepper from './QuantityStepper.jsx';
import ReceiptButton from './Receipt.jsx';
import { Button } from './ui/button.jsx';
import { Segmented } from './ui/segmented.jsx';

const SERVING = {
  dine_in: <span className="flex items-center justify-center gap-2"><Armchair className="size-[18px]" aria-hidden="true" />Dine in</span>,
  away: <span className="flex items-center justify-center gap-2"><ShoppingBag className="size-[18px] max-sm:hidden" aria-hidden="true" />Takeaway/Delivery</span>,
};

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
      <section className="card cart text-center" role="status">
        <motion.div
          className="mx-auto text-success"
          initial={{ scale: 0, rotate: -30 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 16 }}
        >
          <CircleCheck className="size-16" strokeWidth={1.6} aria-hidden="true" />
        </motion.div>
        <h2>Order #{orderNumber(created.id)} created</h2>
        <p>Your order is with the kitchen. {created.customer} · {formatPrice(created.total)}</p>
        <Button size="lg" onClick={onViewOrders}>Follow my order</Button>
        <ReceiptButton order={created} />
        <Button variant="outline" onClick={onViewMenu}>Order something else</Button>
      </section>
    );
  }

  return (
    <form className="card cart" onSubmit={handleSubmit}>
      <div className="cart-line">
        <h2>Order ticket</h2>
        <Button variant="outline" onClick={onViewMenu}><Plus aria-hidden="true" />Add dishes</Button>
      </div>

      {draft.items.length === 0 ? (
        <p className="muted">No dishes yet. Choose some from the menu and they appear here.</p>
      ) : (
        <ul className="cart-items">
          <AnimatePresence initial={false}>
            {draft.items.map(({ dishId, quantity }) => {
              const dish = byId.get(dishId);
              return (
                <motion.li
                  key={dishId}
                  className="grid gap-2 overflow-hidden border-b border-dashed py-3"
                  exit={{ opacity: 0, height: 0, paddingBlock: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <div className="cart-line">
                    <span className="dish-name">{dish.name}</span>
                    <span>{formatPrice(dish.price * Number(quantity))}</span>
                  </div>
                  {!dish.available && <p className="error">Sold out. Remove it to continue.</p>}
                  <div className="cart-line">
                    <QuantityStepper name={dish.name} quantity={quantity} onChange={(q) => setQuantity(dishId, q)} />
                    <Button variant="link" size="inline" className="text-destructive" onClick={() => setQuantity(dishId, 0)}>Remove</Button>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}

      <Segmented
        label="Order type"
        options={SERVING}
        value={isDineIn ? 'dine_in' : 'away'}
        onChange={(serving) => {
          if (serving === 'dine_in') change({ type: 'dine_in' });
          else if (isDineIn) change({ type: 'takeaway' });
        }}
      />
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
      <div className="cart-line total border-t pt-4 text-xl">
        <span>Total</span>
        <span>{formatPrice(orderTotal(draft.items, dishes))}</span>
      </div>
      <Button type="submit" size="lg" disabled={saving || draft.items.length === 0}>
        {saving ? 'Creating…' : 'Create ticket'}
      </Button>
    </form>
  );
}
