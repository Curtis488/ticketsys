import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { CATEGORY_LABELS, toPesewas } from '../util.js';
import CategoryIcon from './CategoryIcon.jsx';
import PageHead from './PageHead.jsx';
import { Button } from './ui/button.jsx';
import { Switch } from './ui/switch.jsx';

const EMPTY_DISH = { name: '', description: '', category: 'soups', price: '' };

export default function MenuEditor({ dishes, reloadDishes }) {
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState(null);

  // Returns whether the change was saved.
  async function save(action) {
    setError('');
    try {
      await action();
      await reloadDishes();
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    }
  }

  return (
    <div className="menu-editor">
      <PageHead title="Edit menu" text="Add dishes, change prices and mark what is available." />
      <div className="card">
        <h3>Add a dish</h3>
        <DishForm initial={EMPTY_DISH} submitLabel="Add dish" onSave={(dish) => save(() => api.addDish(dish))} />
      </div>
      {error && <p className="error menu-error" role="alert">{error}</p>}

      {Object.entries(CATEGORY_LABELS).map(([category, label]) => {
        const rows = dishes.filter((d) => d.category === category);
        return rows.length > 0 && (
          <section key={category}>
            <h3 className="section-title"><CategoryIcon category={category} className="size-9 [&_svg]:size-5" />{label}</h3>
            <ul className="card menu-rows">
              {rows.map((d) => d.id === editingId ? (
                <li key={d.id} className="editing">
                  <DishForm
                    initial={{
                      name: d.name,
                      description: d.description,
                      category: d.category,
                      price: (d.price / 100).toFixed(2),
                    }}
                    submitLabel="Save"
                    onSave={async (changes) => {
                      const saved = await save(() => api.updateDish(d.id, changes));
                      if (saved) setEditingId(null);
                      return saved;
                    }}
                    onCancel={() => {
                      setError('');
                      setEditingId(null);
                    }}
                  />
                </li>
              ) : (
                <li key={d.id}>
                  <div>
                    <div className="dish-name">{d.name}</div>
                    <div className="muted">{d.description}</div>
                  </div>
                  <PriceInput dish={d} onSave={(price) => save(() => api.updateDish(d.id, { price }))} />
                  <label className="check">
                    <Switch
                      checked={d.available}
                      aria-label={`${d.name} available`}
                      onCheckedChange={(available) => save(() => api.updateDish(d.id, { available }))}
                    />
                    Available
                  </label>
                  <Button variant="outline" size="sm" aria-label={`Edit ${d.name}`} onClick={() => setEditingId(d.id)}>Edit</Button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

// Saves on Enter or when the field loses focus; an invalid or refused price goes back to the saved one.
function PriceInput({ dish, onSave }) {
  const saved = (dish.price / 100).toFixed(2);
  const [value, setValue] = useState(saved);
  useEffect(() => setValue(saved), [saved]);

  async function commit(e) {
    if (value === '' || !e.target.validity.valid) return setValue(saved);
    const price = toPesewas(value);
    if (price === dish.price || !(await onSave(price))) setValue(saved);
  }

  return (
    <label className="price">
      GH₵
      <input
        type="number"
        min="0"
        max="10000"
        step="0.01"
        aria-label={`Price of ${dish.name}`}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
    </label>
  );
}

// Used for both adding and editing. `onSave` returns whether it worked.
function DishForm({ initial, submitLabel, onSave, onCancel }) {
  const [dish, setDish] = useState(initial);
  const [saving, setSaving] = useState(false);
  const field = (name) => ({
    value: dish[name],
    onChange: (e) => setDish((d) => ({ ...d, [name]: e.target.value })),
  });

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    if (await onSave({ ...dish, price: toPesewas(dish.price) })) setDish(initial);
    setSaving(false);
  }

  return (
    <form className="dish-form" onSubmit={handleSubmit}>
      <label>Dish name <input {...field('name')} required maxLength={100} autoFocus={Boolean(onCancel)} /></label>
      <label>Description <input {...field('description')} maxLength={300} /></label>
      <label>
        Category
        <select {...field('category')}>
          {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </label>
      <label>
        Price (GH₵) <input {...field('price')} type="number" min="0" max="10000" step="0.01" required />
      </label>
      <div className="actions">
        <Button type="submit" disabled={saving}>{submitLabel}</Button>
        {onCancel && <Button variant="outline" onClick={onCancel}>Cancel</Button>}
      </div>
    </form>
  );
}
