import React from 'react';
import { Assessments } from './Assessments.jsx';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog.jsx';
export function AssessmentDialog({ record, cycles, cycleId, onClose, onChanged }) {
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="sm:max-w-xl" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>Assessment</DialogTitle>
        </DialogHeader>
        <Assessments
          formOnly
          cycles={cycles}
          cycleId={cycleId}
          initialRecord={record}
          onChanged={async (saved) => {
            await onChanged(saved);
            onClose();
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
