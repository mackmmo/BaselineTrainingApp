import React from 'react';
import { SessionExercises } from './SessionExercises';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './components/ui/dialog';
export function SessionInspect({
  session,
  onClose,
  ...props
}) {
  return <Dialog open onOpenChange={open => {
    if (!open) onClose();
  }}><DialogContent className="sm:max-w-xl"><DialogHeader><DialogTitle>{session.name}</DialogTitle><DialogDescription>{session.date}{session.kind==='climbing'?' · Climbing':` · ${session.exercises.length} exercises`}</DialogDescription></DialogHeader><SessionExercises session={session} {...props} /></DialogContent></Dialog>;
}
