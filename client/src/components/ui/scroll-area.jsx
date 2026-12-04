'use client';

import * as ScrollAreaPrimitive from '@radix-ui/react-scroll-area';
import { cn } from '@/lib/utils';

const ScrollArea = ScrollAreaPrimitive.Root;
const ScrollBar = ScrollAreaPrimitive.ScrollAreaScrollbar;

function ScrollAreaScrollbar({ className, orientation, ...props }) {
  return (
    <ScrollAreaPrimitive.ScrollAreaScrollbar
      className={cn(
        'flex touch-none select-none transition-colors',
        orientation === 'vertical' && 'h-full w-2.5 border-l border-[rgb(var(--border-subtle))] p-[1px]',
        orientation === 'horizontal' && 'w-full h-2.5 border-t border-[rgb(var(--border-subtle))] p-[1px]',
        className
      )}
      {...props}
    >
      <ScrollAreaPrimitive.ScrollAreaThumb
        className={cn(
          'relative flex-1 rounded-full bg-[rgb(var(--border-strong))]',
          orientation === 'vertical' && 'min-h-20',
          orientation === 'horizontal' && 'min-w-20'
        )}
      />
    </ScrollAreaPrimitive.ScrollAreaScrollbar>
  );
}

export { ScrollArea, ScrollAreaScrollbar as ScrollBar };