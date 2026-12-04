import { cn } from '@/lib/utils';

export function Skeleton({ className, ...props }) {
  return (
    <div
      className={cn('animate-pulse rounded-lg bg-[rgb(var(--surface-3))]', className)}
      {...props}
    />
  );
}