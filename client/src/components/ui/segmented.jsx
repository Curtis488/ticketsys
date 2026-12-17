import { useId } from 'react';
import { motion } from 'motion/react';
import { cn } from '../../lib/utils.js';

// A row of choices where one is picked; the highlight slides to it. `options` is { value: label }.
export function Segmented({ label, options, value, onChange, className }) {
  const id = useId();
  return (
    <div role="group" aria-label={label} className={cn('flex gap-1 rounded-xl border bg-hover p-1', className)}>
      {Object.entries(options).map(([key, text]) => {
        const picked = key === value;
        return (
          <button
            key={key}
            type="button"
            aria-pressed={picked}
            onClick={() => onChange(key)}
            className={cn(
              'relative isolate min-h-9 flex-1 rounded-lg px-3.5 font-semibold whitespace-nowrap transition-colors pointer-coarse:min-h-11',
              picked ? 'text-white' : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {picked && (
              <motion.span
                layoutId={id}
                transition={{ type: 'spring', bounce: 0.15, duration: 0.4 }}
                className="absolute inset-0 -z-10 rounded-lg bg-primary shadow-sm"
              />
            )}
            {text}
          </button>
        );
      })}
    </div>
  );
}
