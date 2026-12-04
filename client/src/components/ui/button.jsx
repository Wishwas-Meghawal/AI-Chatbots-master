import * as Slot from '@radix-ui/react-slot';
import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';
import { forwardRef } from 'react';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--ring))] focus-visible:ring-offset-2 focus-visible:ring-offset-[rgb(var(--ring-offset))] disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]',
  {
    variants: {
      variant: {
        default: 'bg-[rgb(var(--accent))] text-[rgb(var(--accent-foreground))] hover:bg-[rgb(var(--accent))]/90 shadow-md shadow-[rgb(var(--accent))]/25',
        destructive: 'bg-[rgb(var(--destructive))] text-[rgb(var(--destructive-foreground))] hover:bg-[rgb(var(--destructive))]/90 shadow-md shadow-[rgb(var(--destructive))]/25',
        outline: 'border border-[rgb(var(--border-default))] bg-transparent hover:bg-[rgb(var(--surface-2))] hover:border-[rgb(var(--border-strong))]',
        secondary: 'bg-[rgb(var(--surface-2))] text-[rgb(var(--foreground))] hover:bg-[rgb(var(--surface-3))] border border-[rgb(var(--border-subtle))]',
        ghost: 'bg-transparent hover:bg-[rgb(var(--surface-2))]',
        link: 'text-[rgb(var(--accent))] underline-offset-4 hover:underline',
        subtle: 'bg-[rgb(var(--accent-muted))] text-[rgb(var(--accent))] hover:bg-[rgb(var(--accent-muted))]/80 border border-[rgb(var(--accent))/20]',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-9 rounded-lg px-3 text-xs',
        lg: 'h-11 rounded-xl px-6 text-base',
        xl: 'h-12 rounded-xl px-7 text-base',
        icon: 'h-10 w-10',
        iconSm: 'h-8 w-8',
        iconLg: 'h-12 w-12',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

const Button = forwardRef(({ className, variant, size, asChild = false, ...props }, ref) => {
  const Comp = asChild ? Slot.Slot : 'button';
  return (
    <Comp
      ref={ref}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
});
Button.displayName = 'Button';

export { Button, buttonVariants };