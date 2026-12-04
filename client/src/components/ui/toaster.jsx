'use client';

import { Toaster as Sonner } from 'sonner';
import { useTheme } from '@/hooks/useTheme';
import { cn } from '@/lib/utils';

export function Toaster() {
  const { isDark } = useTheme();

  return (
    <Sonner
      theme={isDark ? 'dark' : 'light'}
      position="bottom-right"
      closeButton
      className={cn(
        'toaster',
        'bg-[rgb(var(--surface-1))] border border-[rgb(var(--border-default))]',
        'toast:bg-[rgb(var(--surface-2))] toast:border toast:border-[rgb(var(--border-default))]',
        'toast:shadow-lg toast:rounded-xl'
      )}
      toastOptions={{
        duration: 4000,
        classNames: {
          toast: 'bg-[rgb(var(--surface-2))] text-[rgb(var(--foreground))] border border-[rgb(var(--border-default))] rounded-xl shadow-lg',
          description: 'text-[rgb(var(--muted-foreground))]',
          actionButton: 'bg-[rgb(var(--accent))] text-[rgb(var(--accent-foreground))] hover:bg-[rgb(var(--accent))]/90',
          cancelButton: 'bg-[rgb(var(--surface-3))] text-[rgb(var(--foreground))] hover:bg-[rgb(var(--surface-2))]',
        },
      }}
    />
  );
}