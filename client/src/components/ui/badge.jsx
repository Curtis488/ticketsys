import { cva } from 'class-variance-authority';
import { cn } from '../../lib/utils.js';

// From shadcn/ui, with one look for each order status.
const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[13px] font-semibold whitespace-nowrap [&_svg]:size-3.5',
  {
    variants: {
      variant: {
        outline: 'border text-muted-foreground',
        new: 'bg-primary-soft text-primary-text',
        preparing: 'bg-amber-soft text-amber',
        ready: 'bg-success-soft text-success',
        completed: 'bg-hover text-foreground',
        cancelled: 'bg-destructive-soft text-destructive',
      },
    },
    defaultVariants: { variant: 'outline' },
  }
);

export function Badge({ className, variant, ...props }) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
