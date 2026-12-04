'use client';

import * as LabelPrimitive from '@radix-ui/react-label';
import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const labelVariants = cva(
  'text-xs font-semibold uppercase tracking-wider text-[rgb(var(--muted-foreground))]'
);

const Label = LabelPrimitive.Root;

function LabelStyled({ className, ...props }) {
  return (
    <LabelPrimitive.Root
      className={cn(labelVariants(), className)}
      {...props}
    />
  );
}

export { LabelStyled as Label };