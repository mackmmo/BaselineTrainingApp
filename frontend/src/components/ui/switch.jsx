import React from 'react';
import { Switch as SwitchPrimitive } from 'radix-ui';
import { cn } from '@/lib/utils';

export function Switch({ className, ...props }) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      type="button"
      className={cn(
        'inline-flex justify-start h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent p-0 shadow-xs outline-none transition-colors',
        'data-[state=unchecked]:bg-muted-foreground/45 data-[state=checked]:bg-primary focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="pointer-events-none block size-4 rounded-full bg-white shadow-sm transition-transform data-[state=unchecked]:translate-x-0 data-[state=checked]:translate-x-[calc(1.25rem-4px)] motion-reduce:transition-none"
      />
    </SwitchPrimitive.Root>
  );
}
