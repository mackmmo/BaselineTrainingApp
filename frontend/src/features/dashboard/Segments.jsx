import React from 'react';
import { Button } from '../../components/ui/button.jsx';

export function Segments({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1 rounded-lg bg-muted p-1">
      {Object.entries(options).map(([key, text]) => (
        <Button
          key={key}
          type="button"
          size="sm"
          variant={key === value ? 'default' : 'ghost'}
          className="min-h-8 h-auto flex-1 px-1 text-xs whitespace-normal"
          aria-pressed={key === value}
          onClick={() => onChange(key)}
        >
          {text}
        </Button>
      ))}
    </div>
  );
}
