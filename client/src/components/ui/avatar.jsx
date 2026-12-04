'use client';

import * as AvatarPrimitive from '@radix-ui/react-avatar';
import { cn } from '@/lib/utils';

const Avatar = AvatarPrimitive.Root;
const AvatarImage = AvatarPrimitive.Image;
const AvatarFallback = AvatarPrimitive.Fallback;

function AvatarImageStyled({ className, ...props }) {
  return (
    <AvatarPrimitive.Image
      className={cn('aspect-square h-full w-full rounded-full object-cover', className)}
      {...props}
    />
  );
}

function AvatarFallbackStyled({ className, ...props }) {
  return (
    <AvatarPrimitive.Fallback
      className={cn(
        'flex h-full w-full items-center justify-center rounded-full bg-[rgb(var(--surface-3))] text-[rgb(var(--muted-foreground))] font-medium',
        className
      )}
      {...props}
    />
  );
}

export { Avatar, AvatarImageStyled as AvatarImage, AvatarFallbackStyled as AvatarFallback };