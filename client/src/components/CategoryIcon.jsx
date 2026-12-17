import { CirclePlus, CupSoda, Flame, Salad, Soup, Wheat } from 'lucide-react';
import { cn } from '../lib/utils.js';

export const CATEGORY_ICONS = { soups: Soup, rice: Wheat, grills: Flame, sides: Salad, extras: CirclePlus, drinks: CupSoda };

// Each kind of food has its own icon and colour; the colours are in styles.css.
export default function CategoryIcon({ category, className }) {
  const Icon = CATEGORY_ICONS[category];
  return (
    <span aria-hidden="true" className={cn('category-icon grid size-11 shrink-0 place-items-center rounded-xl [&_svg]:size-6', category, className)}>
      <Icon />
    </span>
  );
}
