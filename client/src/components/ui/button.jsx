import { cva } from 'class-variance-authority';
import { cn } from '../../lib/utils.js';

// From shadcn/ui, in this app's colours.
const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-lg border border-transparent text-[15px] font-semibold whitespace-nowrap transition-[color,background-color,border-color,box-shadow,transform] select-none active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 pointer-coarse:min-h-11 [&_svg]:size-[18px] [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'bg-primary text-white shadow-sm hover:bg-primary-hover',
        outline: 'border-input bg-field text-foreground shadow-xs hover:border-primary-text hover:bg-hover',
        destructive: 'border-input bg-field text-destructive shadow-xs hover:border-destructive hover:bg-destructive-soft',
        ghost: 'text-muted-foreground hover:bg-hover hover:text-foreground',
        link: 'text-primary-text underline-offset-4 hover:underline',
        header: 'border-white/30 text-white hover:bg-white/10 aria-[current]:border-gold aria-[current]:bg-white/10',
      },
      size: {
        default: 'h-10 px-4',
        sm: 'h-9 px-3 text-sm',
        lg: 'h-12 px-5 text-base',
        icon: 'size-10 pointer-coarse:min-w-11',
        inline: 'h-auto px-1',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  }
);

export function Button({ className, variant, size, type = 'button', ...props }) {
  return <button type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
