import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '../../components/ui/popover.jsx';
import { Button } from '../../components/ui/button.jsx';
import { dashboardSections } from './dashboardData.js';

export function AddWidget({
  cell,
  disabled,
  canAddChart,
  visibleWidgetKeys,
  onAdd,
  onCreateChart,
}) {
  const [isOpen, setOpen] = useState(false);
  const hiddenWidgets = Object.entries(dashboardSections).filter(
    ([key]) => !['next', 'upcoming'].includes(key) && !visibleWidgetKeys.includes(key),
  );
  if (!canAddChart && !hiddenWidgets.length) return null;
  const label = cell.width
    ? 'Add widget here (' + (cell.width === 'half' ? 'half' : 'one-third') + ' width)'
    : 'Add widget';
  return (
    <Popover open={isOpen} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          aria-label={label}
          title={label}
          disabled={disabled}
          className={
            'widget-placeholder widget-' +
            (cell.width || 'full') +
            (cell.mobileOnly ? ' mobile-add-only' : '')
          }
        >
          <Plus className="size-6" aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="center" className="w-56 space-y-1">
        {canAddChart && (
          <Button
            variant="ghost"
            className="w-full justify-start"
            onClick={() => {
              setOpen(false);
              onCreateChart();
            }}
          >
            Chart
          </Button>
        )}
        {hiddenWidgets.map(([key, label]) => (
          <Button
            key={key}
            variant="ghost"
            className="w-full justify-start"
            onClick={() => {
              setOpen(false);
              onAdd(key);
            }}
          >
            {label}
          </Button>
        ))}
      </PopoverContent>
    </Popover>
  );
}
