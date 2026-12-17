import { Switch as SwitchPrimitive } from 'radix-ui';
import { cn } from '../../lib/utils.js';

// From shadcn/ui. The invisible edge around it makes it easier to tap.
export function Switch({ className, ...props }) {
  return (
    <SwitchPrimitive.Root
      className={cn(
        'relative inline-flex h-6 min-h-0 w-11 shrink-0 items-center rounded-full border border-transparent bg-switch-off transition-colors after:absolute after:-inset-2.5 disabled:opacity-50 data-[state=checked]:bg-primary',
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb className="pointer-events-none block size-5 translate-x-px rounded-full bg-white shadow-sm transition-transform data-[state=checked]:translate-x-[21px]" />
    </SwitchPrimitive.Root>
  );
}
