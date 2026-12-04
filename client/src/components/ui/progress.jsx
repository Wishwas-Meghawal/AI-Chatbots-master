import { cn } from '@/lib/utils';

export function Progress({ className, value, ...props }) {
  return (
    <div
      className={cn(
        'relative h-1.5 w-full overflow-hidden rounded-full bg-[rgb(var(--surface-3))]',
        className
      )}
      {...props}
    >
      <div
        className="h-full bg-[rgb(var(--accent))] transition-all duration-300 ease-out"
        style={{ width: `${Math.min(Math.max(value, 0), 100)}%` }}
      />
    </div>
  );
}