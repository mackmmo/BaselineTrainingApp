import React from 'react';
import { Checkbox } from '../../components/ui/checkbox.jsx';

export function CompletionBubble({ name, checked, disabled, onToggle }) {
  return (
    <label className="flex size-11 shrink-0 cursor-pointer items-center justify-center">
      <Checkbox
        aria-label={name}
        className="size-6 rounded-full border-2 border-muted-foreground/60 data-[state=checked]:border-primary [&_svg]:size-4"
        checked={checked}
        disabled={disabled}
        onCheckedChange={onToggle}
      />
    </label>
  );
}
