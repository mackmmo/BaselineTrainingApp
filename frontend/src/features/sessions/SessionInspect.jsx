import React, {useState} from 'react';
import {AppButton, AppLabel, AppInput} from '../../components/app-ui.jsx';
import { SessionExercises } from './SessionExercises.jsx';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../../components/ui/dialog.jsx';
export function SessionInspect({
  session,
  onClose,
  ...props
}) {
  return <Dialog open onOpenChange={open => {
    if (!open) onClose();
  }}><DialogContent className="sm:max-w-xl"><DialogHeader><DialogTitle>{session.name}</DialogTitle><DialogDescription>{session.date}{session.kind==='climbing'?' · Climbing':` · ${session.exercises.length} exercises`}</DialogDescription></DialogHeader><SessionDetails key={session.id} session={session} {...props} /></DialogContent></Dialog>;
}

export function SessionDetails({session, onEditSession, onDeleteSession, ...props}) {
  const [editing, setEditing] = useState(false);
  const canEdit = onEditSession || onDeleteSession || (session.kind !== 'climbing' && (props.onWorkouts || props.onDelete || props.onReorder));
  return <>
    {canEdit && <div className="flex justify-end mb-2"><AppButton type="button" disabled={props.busy} onClick={() => setEditing(value => !value)}>{editing ? 'Done editing' : 'Edit'}</AppButton></div>}
    {editing && session.status !== 'completed' && onEditSession && <form onSubmit={e => {
      e.preventDefault();
      const data = new FormData(e.currentTarget);
      onEditSession(session, {name: data.get('name').trim(), date: data.get('date'), ...(session.kind==='climbing'?{minutes:Number(data.get('hours'))*60+Number(data.get('minutes'))}:{})});
    }}><div className="form-row"><AppLabel>Session name<AppInput name="name" required maxLength={120} disabled={props.busy} defaultValue={session.name}/></AppLabel><AppLabel>Date<AppInput name="date" type="date" required disabled={props.busy} defaultValue={session.date}/></AppLabel></div>{session.kind==='climbing'&&<div className="form-row"><AppLabel>Hours<AppInput name="hours" required type="number" min="0" max="24" disabled={props.busy} defaultValue={Math.floor(session.minutes/60)}/></AppLabel><AppLabel>Minutes<AppInput name="minutes" required type="number" min="0" max="59" disabled={props.busy} defaultValue={session.minutes%60}/></AppLabel></div>}<AppButton disabled={props.busy}>Save session</AppButton></form>}
    <SessionExercises session={session} {...props} readOnly={!editing}/>
    {session.kind==='climbing'&&session.status==='completed'&&props.onBegin&&<AppButton disabled={props.busy} onClick={()=>props.onBegin(session)}>Log climbs</AppButton>}
    {editing && onDeleteSession && <AppButton className="text-button danger" disabled={props.busy} onClick={() => onDeleteSession(session)}>Delete session</AppButton>}
  </>;
}
