import { useState } from 'react';
import { ArrowRight, Plus, UtensilsCrossed } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '../lib/utils.js';
import { CATEGORY_LABELS, formatPrice } from '../util.js';
import { orderTotal } from '../useDraft.js';
import { KentePattern } from './Brand.jsx';
import { CATEGORY_ICONS } from './CategoryIcon.jsx';
import DishPhoto, { PhotoCredits } from './DishPhoto.jsx';
import QuantityStepper from './QuantityStepper.jsx';
import { Button } from './ui/button.jsx';

// The menu: choose dishes and how many. The rest of the order is filled in on the ticket page.
export default function NewOrder({ userName, dishes, order, onViewTicket }) {
  const [category, setCategory] = useState('');
  const { draft, itemCount, setQuantity } = order;
  const quantities = new Map(draft.items.map((i) => [i.dishId, i.quantity]));
  const categories = Object.keys(CATEGORY_LABELS).filter((c) => dishes.some((d) => d.category === c));

  return (
    <section aria-label="Dishes">
      <div className="relative isolate mb-5 overflow-hidden rounded-2xl bg-[#14284b] px-5 py-7 text-white shadow-card md:px-9 md:py-10">
        <KentePattern className="-z-10 opacity-25 mask-l-from-20% mask-l-to-75%" />
        <h2 className="text-3xl wrap-anywhere md:text-4xl">Akwaaba, {userName}</h2>
        <p className="mt-1.5 text-lg text-[#d5deec]">What would you like to eat today?</p>
      </div>

      <div className="categories" role="group" aria-label="Kinds of food">
        {['', ...categories].map((c) => {
          const Icon = CATEGORY_ICONS[c] ?? UtensilsCrossed;
          return (
            <Button
              key={c}
              variant={category === c ? 'default' : 'outline'}
              className="shrink-0 rounded-full"
              aria-pressed={category === c}
              onClick={() => setCategory(c)}
            >
              <Icon aria-hidden="true" />
              {CATEGORY_LABELS[c] || 'All'}
            </Button>
          );
        })}
      </div>

      {categories.filter((c) => !category || c === category).map((c) => (
        <motion.div key={c} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
          <h3 className="section-title">{CATEGORY_LABELS[c]}</h3>
          {c === 'extras' && (
            <p className="muted -mt-2 mb-3">
              Add more to your food. If you order several dishes, say which one it goes with in the notes on your ticket.
            </p>
          )}
          <div className="dishes">
            {dishes.filter((d) => d.category === c).map((d) => (
              <Dish key={d.id} dish={d} quantity={quantities.get(d.id)} onQuantity={(q) => setQuantity(d.id, q)} />
            ))}
          </div>
        </motion.div>
      ))}

      <PhotoCredits dishes={dishes} />

      <AnimatePresence>
        {draft.items.length > 0 && (
          <motion.div
            className="ticket-bar"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            transition={{ type: 'spring', bounce: 0.25, duration: 0.45 }}
          >
            <Button size="lg" className="h-14 w-full justify-between rounded-2xl shadow-raised" onClick={onViewTicket}>
              <span>View ticket ({itemCount})</span>
              <span className="flex items-center gap-2">
                {formatPrice(orderTotal(draft.items, dishes))}
                <ArrowRight aria-hidden="true" />
              </span>
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

// The whole card adds the dish; once it's on the ticket, the card shows how many.
function Dish({ dish, quantity, onQuantity }) {
  const selected = quantity !== undefined;
  return (
    <div
      className={cn(
        'dish flex flex-col overflow-hidden rounded-2xl border bg-card p-3.5 shadow-card transition-[border-color,box-shadow,background-color] md:p-4',
        selected && 'selected border-primary-text bg-primary-soft ring-1 ring-primary-text',
        !selected && dish.available && 'hover:border-primary-text hover:shadow-raised'
      )}
    >
      <button
        type="button"
        className="dish-main flex flex-1 flex-col gap-1 rounded-lg text-left"
        aria-pressed={selected}
        disabled={!dish.available}
        onClick={() => !selected && onQuantity(1)}
      >
        <span className="dish-name text-[17px] leading-snug">{dish.name}</span>
        {/* The picture is shown first and reaches the edges of the card; the name is read out first. */}
        <span className="relative -order-1 -mx-3.5 -mt-3.5 mb-2 block md:-mx-4 md:-mt-4">
          <DishPhoto dish={dish} />
          <span className="amount absolute right-2 bottom-2 rounded-lg bg-card px-2 py-0.5 text-[16px] font-semibold shadow-card">
            {formatPrice(dish.price)}
          </span>
        </span>
        {dish.description && <span className="muted leading-snug">{dish.description}</span>}
        <span className="flex-1" />
        {!selected && (
          <span
            className={cn(
              'mt-2 flex h-10 items-center justify-center gap-1.5 rounded-lg font-semibold pointer-coarse:h-11',
              dish.available ? 'bg-primary-soft text-primary-text' : 'bg-destructive-soft text-destructive'
            )}
          >
            {dish.available ? <><Plus className="size-[18px]" aria-hidden="true" /> Add</> : 'Sold out'}
          </span>
        )}
      </button>
      {selected && (
        <motion.div className="mt-3 [&_input]:w-0 [&_input]:flex-1" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <QuantityStepper name={dish.name} quantity={quantity} onChange={onQuantity} />
        </motion.div>
      )}
    </div>
  );
}
