import { cn } from '@/lib/utils';

export function Textarea({ className, ...props }) {
  return (
    <textarea
      className={cn(
        'flex min-h-[80px] w-full rounded-xl border border-[rgb(var(--border-default))] bg-[rgb(var(--surface-1))] px-3.5 py-2.5 text-sm text-[rgb(var(--foreground))] placeholder:text-[rgb(var(--muted-foreground))]',
        'focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:border-transparent',
        'disabled:cursor-not-allowed disabled:opacity-50',
        'transition-all duration-150 resize-none',
        className
      )}
      {...props}
    />
  );
}