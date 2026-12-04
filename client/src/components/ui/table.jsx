import { cn } from '@/lib/utils';

export function Table({ className, ...props }) {
  return (
    <div className="relative w-full overflow-x-auto">
      <table
        className={cn('w-full caption-bottom text-sm', className)}
        {...props}
      />
    </div>
  );
}

export function TableHeader({ className, ...props }) {
  return (
    <thead className={cn('[&_tr]:border-b', className)} {...props} />
  );
}

export function TableBody({ className, ...props }) {
  return (
    <tbody className={cn('[&_tr:last-child]:border-0', className)} {...props} />
  );
}

export function TableFooter({ className, ...props }) {
  return (
    <tfoot className={cn('border-t bg-[rgb(var(--surface-2))/50] font-medium [&>tr]:last:border-b-0', className)} {...props} />
  );
}

export function TableRow({ className, ...props }) {
  return (
    <tr className={cn('border-b border-[rgb(var(--border-subtle))] transition-colors hover:bg-[rgb(var(--surface-2))/50] data-[state=selected]:bg-[rgb(var(--accent))/10]', className)} {...props} />
  );
}

export function TableHead({ className, ...props }) {
  return (
    <th className={cn('h-10 px-4 text-left align-middle font-semibold text-[rgb(var(--muted-foreground))] [&:has([role=checkbox])]:pr-0', className)} {...props} />
  );
}

export function TableCell({ className, ...props }) {
  return (
    <td className={cn('p-4 align-middle [&:has([role=checkbox])]:pr-0', className)} {...props} />
  );
}

export function TableCaption({ className, ...props }) {
  return (
    <caption className={cn('mt-4 text-sm text-[rgb(var(--muted-foreground))]', className)} {...props} />
  );
}