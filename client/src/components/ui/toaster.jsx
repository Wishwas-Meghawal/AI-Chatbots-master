'use client';

import { Toaster as Sonner } from 'sonner';
import { cn } from '@/lib/utils';

export function Toaster() {
  return (
    <Sonner
      theme="system"
      className={cn(
        'toaster',
        'bg-[rgb(var(--surface-1))] border border-[rgb(var(--border-default))]',
        'data-[theme=dark]:bg-[rgb(var(--surface-1))] data-[theme=dark]:border-[rgb(var(--border-default))]',
        'toast:bg-[rgb(var(--surface-2))] toast:border toast:border-[rgb(var(--border-default))]',
        'toast:shadow-lg toast:rounded-xl'
      )}
      toastOptions={{
        classNames: {
          toast: 'bg-[rgb(var(--surface-2))] border border-[rgb(var(--border-default))] rounded-xl shadow-lg',
          description: 'text-[rgb(var(--muted-foreground))]',
          actionButton: 'bg-[rgb(var(--accent))] text-[rgb(var(--accent-foreground))] hover:bg-[rgb(var(--accent))]/90',
          cancelButton: 'bg-[rgb(var(--surface-3))] hover:bg-[rgb(var(--surface-2))]',
        },
      }}
    />
  );
}