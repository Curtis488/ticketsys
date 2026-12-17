import { useId } from 'react';
import { Soup } from 'lucide-react';
import { cn } from '../lib/utils.js';

export function Logo({ className }) {
  return (
    <span
      aria-hidden="true"
      className={cn('grid size-10 shrink-0 place-items-center rounded-xl bg-gold text-[#14284b] shadow-sm [&_svg]:size-6', className)}
    >
      <Soup strokeWidth={2.2} />
    </span>
  );
}

// Blocks of alternating stripes, after woven kente cloth. Fills its positioned parent.
export function KentePattern({ className }) {
  const id = useId();
  return (
    <svg aria-hidden="true" className={cn('pointer-events-none absolute inset-0 size-full text-gold opacity-15', className)}>
      <defs>
        <pattern id={id} width="96" height="96" patternUnits="userSpaceOnUse">
          <g fill="currentColor">
            <path d="M0 4h48v5H0zM0 15h48v3H0zM0 30h48v3H0zM0 39h48v5H0zM18 21h12v6H18z" />
            <path d="M52 0h5v48h-5zM63 0h3v48h-3zM78 0h3v48h-3zM87 0h5v48h-5zM69 18h6v12h-6z" />
            <path d="M4 48h5v48H4zM15 48h3v48h-3zM30 48h3v48h-3zM39 48h5v48h-5zM21 66h6v12h-6z" />
            <path d="M48 52h48v5H48zM48 63h48v3H48zM48 78h48v3H48zM48 87h48v5H48zM66 69h12v6H66z" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}
