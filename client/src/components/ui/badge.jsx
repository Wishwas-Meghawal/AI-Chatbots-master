import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2',
  {
    variants: {
      variant: {
        default: 'border border-[rgb(var(--border-default))] bg-[rgb(var(--surface-2))] text-[rgb(var(--foreground))]',
        secondary: 'border border-[rgb(var(--border-default))] bg-[rgb(var(--surface-2))] text-[rgb(var(--foreground))]',
        destructive: 'border border-[rgb(var(--destructive))/30] bg-[rgb(var(--destructive-muted))] text-[rgb(var(--destructive))]',
        success: 'border border-[rgb(var(--success))/30] bg-[rgb(var(--success-muted))] text-[rgb(var(--success))]',
        warning: 'border border-[rgb(var(--warning))/30] bg-[rgb(var(--warning-muted))] text-[rgb(var(--warning))]',
        accent: 'border border-[rgb(var(--accent))/30] bg-[rgb(var(--accent-muted))] text-[rgb(var(--accent))]',
        outline: 'border border-[rgb(var(--border-strong))] bg-transparent text-[rgb(var(--foreground))]',
      },
      size: {
        default: 'px-2.5 py-0.5 text-xs',
        sm: 'px-2 py-0.5 text-[11px]',
        lg: 'px-3 py-1 text-sm',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export function Badge({ className, variant, size, ...props }) {
  return (
    <div className={cn(badgeVariants({ variant, size }), className)} {...props} />
  );
}

export { badgeVariants };