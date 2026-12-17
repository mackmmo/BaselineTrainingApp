import React, { useState } from 'react';
import { Button } from '../../components/ui/button.jsx';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog.jsx';
import { AppAlert } from '../../components/app-ui.jsx';

export function SessionEffort({ value, onChange }) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">How hard was the session?</legend>
      <div className="grid grid-cols-5 gap-2">
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
          <Button
            key={n}
            type="button"
            aria-label={'RPE ' + n}
            aria-pressed={value === n}
            className="h-11 px-1 text-base"
            variant={value === n ? 'default' : 'outline'}
            onClick={() => onChange(n)}
          >
            {n}
          </Button>
        ))}
      </div>
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>1 · Easy</span>
        <span>10 · Max effort</span>
      </div>
    </fieldset>
  );
}

export function FinishSession({ busy, error, onClose, onFinish }) {
  const [rating, setRating] = useState(null);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent className="sm:max-w-sm" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>Session RPE</DialogTitle>
        </DialogHeader>
        {error && <AppAlert>{error}</AppAlert>}
        <fieldset disabled={busy} className="space-y-4">
          <SessionEffort value={rating} onChange={setRating} />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>
              Back
            </Button>
            <Button disabled={!rating} onClick={() => onFinish(rating)}>
              Finish
            </Button>
          </div>
        </fieldset>
      </DialogContent>
    </Dialog>
  );
}
