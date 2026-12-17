import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '../../components/ui/button.jsx';
import { Popover, PopoverTrigger, PopoverContent } from '../../components/ui/popover.jsx';

export function ScheduleMenu({ onChoose, completed }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button size="sm">
          Schedule <Plus aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-48 p-1" aria-label="Schedule">
        {Object.entries({
          day: 'Plan session',
          limit: 'Limit bouldering',
          goal: 'Add goal',
          cycles: 'Cycle planner',
        }).map(([key, label]) => (
          <Button
            key={label}
            disabled={completed && (key === 'day' || key === 'limit')}
            variant="ghost"
            className="w-full justify-start"
            onClick={() => {
              setOpen(false);
              onChoose(key);
            }}
          >
            {label}
          </Button>
        ))}
      </PopoverContent>
    </Popover>
  );
}
