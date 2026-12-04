import { forwardRef } from 'react';
import { cn } from '@/lib/utils';

export const Input = forwardRef(function Input({ className, type = 'text', ...props }, ref) {
  return (
    <input
      ref={ref}
      type={type}
      className={cn(
        'flex h-11 sm:h-10 w-full rounded-xl border border-[rgb(var(--border-default))] bg-[rgb(var(--surface-1))] px-3.5 py-2 text-sm text-[rgb(var(--foreground))] placeholder:text-[rgb(var(--muted-foreground))]',
        'focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:border-transparent',
        'disabled:cursor-not-allowed disabled:opacity-50',
        'transition-all duration-150',
        className
      )}
      {...props}
    />
  );
});