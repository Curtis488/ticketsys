import { useEffect, useRef, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { api } from '../api.js';
import { preparePhoto } from '../photo.js';
import { CATEGORY_LABELS, toPesewas } from '../util.js';
import CategoryIcon from './CategoryIcon.jsx';
import DishPhoto, { photoUrl, starterPhoto } from './DishPhoto.jsx';
import PageHead from './PageHead.jsx';
import { Button } from './ui/button.jsx';
import { Switch } from './ui/switch.jsx';

const EMPTY_DISH = { name: '', description: '', category: 'soups', price: '', photo: 'starter' };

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

  // Adds the dish, or changes it when there is an `id`. A new photo is sent after the rest is saved.
  async function saveDish({ newPhoto, ...dish }, id) {
    let photoError;
    const saved = await save(async () => {
      const { id: dishId } = await (id ? api.updateDish(id, dish) : api.addDish(dish));
      if (newPhoto) await api.setDishPhoto(dishId, newPhoto.file).catch((err) => { photoError = err; });
    });
    if (photoError) setError(`${dish.name} was saved, but its photo was not: ${photoError.message}. Select Edit to try again.`);
    return saved;
  }

  return (
    <div className="menu-editor">
      <PageHead title="Edit menu" text="Add dishes and photos, change prices and mark what is available." />
      <div className="card">
        <h3>Add a dish</h3>
        <DishForm initial={EMPTY_DISH} submitLabel="Add dish" onSave={(dish) => saveDish(dish)} />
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
                    id={d.id}
                    initial={{
                      photo: d.photo,
                      name: d.name,
                      description: d.description,
                      category: d.category,
                      price: (d.price / 100).toFixed(2),
                    }}
                    submitLabel="Save"
                    onSave={async (changes) => {
                      const saved = await saveDish(changes, d.id);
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
                  <div className="flex items-center gap-3">
                    <DishPhoto dish={d} className="w-16 shrink-0 rounded-lg" />
                    <div className="min-w-0">
                      <div className="dish-name">{d.name}</div>
                      <div className="muted">{d.description}</div>
                    </div>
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

// Used for both adding and editing, where `id` is the dish's. `onSave` returns whether it worked.
function DishForm({ id, initial, submitLabel, onSave, onCancel }) {
  const [dish, setDish] = useState(initial);
  const [saving, setSaving] = useState(false);
  const field = (name) => ({
    value: dish[name],
    onChange: (e) => setDish((d) => ({ ...d, [name]: e.target.value })),
  });

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    const { photo, ...details } = dish;
    const changes = { ...details, price: toPesewas(dish.price) };
    if (!dish.newPhoto && photo !== initial.photo) changes.photo = photo;
    if (await onSave(changes)) setDish(initial);
    setSaving(false);
  }

  return (
    <form className="dish-form" onSubmit={handleSubmit}>
      <PhotoField dish={{ ...dish, id, available: true }} onChange={(photo) => setDish((d) => ({ ...d, newPhoto: undefined, ...photo }))} />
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

// Nothing is changed until the form is saved. A photo that was just chosen is in `dish.newPhoto`.
function PhotoField({ dish, onChange }) {
  const input = useRef(null);
  const [error, setError] = useState('');
  const src = dish.newPhoto?.url ?? photoUrl(dish);
  const change = (photo) => {
    setError('');
    onChange(photo);
  };

  async function choose(e) {
    const [file] = e.target.files;
    e.target.value = ''; // so that choosing the same photo again counts as a change
    if (!file) return;
    try {
      change({ newPhoto: await preparePhoto(file) });
    } catch {
      setError('That file could not be opened as a photo. Choose a JPEG, PNG or WebP picture.');
    }
  }

  return (
    <div role="group" aria-label="Photo" className="col-span-full flex flex-wrap items-center gap-3">
      <DishPhoto dish={dish} src={src} className="w-28 rounded-lg" />
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" aria-label="Choose a photo" hidden onChange={choose} />
      <div className="flex min-w-0 flex-1 flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => input.current.click()}>
          <ImagePlus aria-hidden="true" />{src ? 'Change photo' : 'Add photo'}
        </Button>
        {src && <Button variant="destructive" size="sm" onClick={() => change({ photo: 'none' })}>Remove photo</Button>}
        {starterPhoto(dish.name) && (dish.newPhoto || dish.photo !== 'starter') && (
          <Button variant="outline" size="sm" onClick={() => change({ photo: 'starter' })}>Use original photo</Button>
        )}
      </div>
      {error && <p className="error w-full" role="alert">{error}</p>}
    </div>
  );
}
