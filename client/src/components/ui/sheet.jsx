'use client';

import * as SheetPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

const Sheet = SheetPrimitive.Root;
const SheetTrigger = SheetPrimitive.Trigger;
const SheetClose = SheetPrimitive.Close;
const SheetPortal = SheetPrimitive.Portal;

function SheetOverlay({ className, ...props }) {
  return (
    <SheetPrimitive.Overlay
      className={cn('fixed inset-0 z-50 bg-black/60 backdrop-blur-sm animate-in fade-in', className)}
      {...props}
    />
  );
}

function SheetContent({ className, children, side = 'right', ...props }) {
  return (
    <SheetPortal>
      <SheetOverlay />
      <SheetPrimitive.Content
        className={cn(
          'fixed z-50 gap-4 bg-[rgb(var(--surface-1))] p-6 shadow-xl transition-all duration-300 animate-in animate-out data-[state=open]:animate-in data-[state=closed]:animate-out',
          side === 'right' &&
            'right-0 top-0 h-full w-full max-w-sm border-l border-[rgb(var(--border-default))] data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right sm:max-w-md',
          side === 'left' &&
            'left-0 top-0 h-full w-full max-w-sm border-r border-[rgb(var(--border-default))] data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left sm:max-w-md',
          side === 'bottom' &&
            'bottom-0 left-0 right-0 h-full max-h-[80vh] border-t border-[rgb(var(--border-default))] data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom',
          side === 'top' &&
            'top-0 left-0 right-0 h-full max-h-[80vh] border-b border-[rgb(var(--border-default))] data-[state=closed]:slide-out-to-top data-[state=open]:slide-in-from-top',
          className
        )}
        {...props}
      >
        {children}
        <SheetPrimitive.Close className="absolute right-4 top-4 rounded-lg opacity-70 ring-offset-[rgb(var(--surface-1))] transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 disabled:pointer-events-none">
          <X className="h-4 w-4" />
          <span className="sr-only">Close</span>
        </SheetPrimitive.Close>
      </SheetPrimitive.Content>
    </SheetPortal>
  );
}

function SheetTitle({ className, ...props }) {
  return (
    <SheetPrimitive.Title
      className={cn('text-lg font-bold leading-none tracking-tight text-[rgb(var(--foreground))]', className)}
      {...props}
    />
  );
}

function SheetDescription({ className, ...props }) {
  return (
    <SheetPrimitive.Description
      className={cn('text-sm text-[rgb(var(--muted-foreground))]', className)}
      {...props}
    />
  );
}

function SheetHeader({ className, ...props }) {
  return (
    <div className={cn('flex flex-col space-y-1.5 p-4', className)} {...props} />
  );
}

export { Sheet, SheetTrigger, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetOverlay, SheetPortal };