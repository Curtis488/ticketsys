import { cn } from '../lib/utils.js';
import PHOTOS from '../dishPhotos.json';
import { CATEGORY_ICONS } from './CategoryIcon.jsx';

// The photos that come with the app belong to the dishes of the starter menu, by name.
// Object.hasOwn, so that a dish called "constructor" doesn't find something that isn't a photo.
export const starterPhoto = (name) => (Object.hasOwn(PHOTOS, name) ? PHOTOS[name] : null);

// `dish.photo` is 'starter', 'none', or the version of a photo the admin uploaded.
export function photoUrl({ id, name, photo }) {
  if (photo === 'none') return null;
  if (photo !== 'starter') return `/api/dishes/${id}/photo/${photo}`;
  const starter = starterPhoto(name);
  return starter && `/dishes/${starter.file}`;
}

// A dish without a photo shows the icon of its category.
// The dish's name is always next to it, so the picture needs no description of its own.
export default function DishPhoto({ dish, src = photoUrl(dish), className }) {
  const look = cn('aspect-4/3 w-full', !dish.available && 'opacity-60 grayscale', className);
  if (src) return <img src={src} alt="" width="480" height="360" loading="lazy" decoding="async" className={cn('object-cover', look)} />;
  const Icon = CATEGORY_ICONS[dish.category];
  return (
    <span aria-hidden="true" className={cn('category-icon grid place-items-center', dish.category, look)}>
      <Icon className="size-2/5 max-h-12 max-w-12" strokeWidth={1.4} />
    </span>
  );
}

// The photographers allow free use as long as they are named.
export function PhotoCredits({ dishes }) {
  const shown = dishes.filter((dish) => dish.photo === 'starter' && starterPhoto(dish.name));
  if (!shown.length) return null;
  return (
    <details className="muted mb-8">
      <summary className="w-fit cursor-pointer py-1.5">Photo credits</summary>
      <p className="my-2">Photos from Wikimedia Commons, cropped and resized. Your dish may look a little different.</p>
      <ul className="grid gap-1 wrap-anywhere">
        {shown.map((dish) => {
          const { by, page, license, licenseUrl } = starterPhoto(dish.name);
          return (
            <li key={dish.id}>
              {dish.name}: <a href={page} target="_blank" rel="noreferrer">{by}</a>,{' '}
              {licenseUrl ? <a href={licenseUrl} target="_blank" rel="noreferrer">{license}</a> : license}
            </li>
          );
        })}
      </ul>
    </details>
  );
}
