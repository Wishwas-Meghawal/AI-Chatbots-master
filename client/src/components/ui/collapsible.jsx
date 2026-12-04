'use client';

import * as CollapsiblePrimitive from '@radix-ui/react-collapsible';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

const Collapsible = CollapsiblePrimitive.Root;
const CollapsibleTrigger = CollapsiblePrimitive.Trigger;
const CollapsibleContent = CollapsiblePrimitive.Content;

function CollapsibleTriggerStyled({ className, children, ...props }) {
  return (
    <CollapsiblePrimitive.Trigger
      className={cn(
        'flex items-center justify-between w-full px-3.5 py-2.5 text-sm font-medium text-[rgb(var(--foreground))] hover:bg-[rgb(var(--surface-2))] rounded-xl transition-colors',
        className
      )}
      {...props}
    >
      {children}
      <ChevronDown className="h-4 w-4 opacity-50 transition-transform duration-200 data-[state=open]:rotate-180" />
    </CollapsiblePrimitive.Trigger>
  );
}

function CollapsibleContentStyled({ className, ...props }) {
  return (
    <CollapsiblePrimitive.Content
      className={cn('overflow-hidden data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-up-2 data-[state=open]:slide-down-2', className)}
      {...props}
    />
  );
}

export { Collapsible, CollapsibleTriggerStyled as CollapsibleTrigger, CollapsibleContentStyled as CollapsibleContent };