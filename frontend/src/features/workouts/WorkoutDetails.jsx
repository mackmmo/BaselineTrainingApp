import {activityTypes,activityLabel} from './activityTypes.js';
import {AppLabel,AppInput,AppTextarea,AppSelect,AppButton} from '../../components/app-ui.jsx';
import React, { useEffect, useRef, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog.jsx';
import { ExerciseInfo } from './ExerciseInfo.jsx';
import { configLabels } from './exerciseGuidance.js';
export function WorkoutDetails({
  exercise,
  editing,
  creating = false,
  index,
  count,
  onClose,
  onSave
}) {
  const [activity,setActivity]=useState(exercise.activity||'unclassified');
  const [config, setConfig] = useState(exercise.config || {});
  const [name, setName] = useState(exercise.name),
    [target, setTarget] = useState(exercise.target);
  return <Dialog open onOpenChange={open => {
    if (!open) onClose();
  }}><DialogContent className="sm:max-w-xl" aria-describedby={undefined}><DialogHeader><DialogTitle>{creating ? 'Create custom exercise' : editing ? 'Edit exercise' : 'Exercise details'}</DialogTitle></DialogHeader>
    <form onSubmit={e => {
        e.preventDefault();
        onSave({
          ...exercise,
          name: name.trim(),
          target: target.trim(),
          config,activity
        }, Number(e.nativeEvent.submitter?.value || 0));
      }}>
      {editing ? <><AppLabel>Exercise name<AppInput required maxLength={120} value={name} onChange={e => setName(e.target.value)} /></AppLabel><AppLabel>Target<AppTextarea required maxLength={200} value={target} onChange={e => setTarget(e.target.value)} /></AppLabel></> : <><p className="eyebrow">{exercise.group}</p><h3>{exercise.name}</h3><p className="details-prescription">{exercise.target}</p>{exercise.note && <p className="muted">{exercise.note}</p>}<p className="preset-source">{exercise.source}</p></>}
      {editing?<AppLabel>Activity<AppSelect value={activity} onChange={e=>setActivity(e.target.value)}>{Object.entries(activityTypes).map(([key,label])=><option key={key} value={key}>{label}</option>)}</AppSelect></AppLabel>:<p className="text-xs text-muted-foreground">{activityLabel(exercise.activity)}</p>}
      <ExerciseInfo exercise={exercise} />
      {editing && <fieldset><legend>Workout settings</legend><div className="form-row">{Object.entries(configLabels).filter(([k]) => k !== 'notes').map(([key, label]) => <AppLabel key={key}>{label}<AppInput type="number" step={['sets', 'reps'].includes(key) ? '1' : '0.1'} min={key === 'weight' ? '-99999' : key === 'rest_seconds' ? '0' : ['sets', 'reps'].includes(key) ? '1' : '0.1'} max="99999" placeholder="Use target" value={config[key] ?? ''} onChange={e => setConfig({
                ...config,
                [key]: e.target.value === '' ? null : Number(e.target.value)
              })} /></AppLabel>)}<AppLabel>Load unit<AppSelect value={config.unit || 'kg'} onChange={e => setConfig({
                ...config,
                unit: e.target.value
              })}><option value="kg">kg</option><option value="lb">lb</option></AppSelect></AppLabel></div><AppLabel>Exercise notes<AppTextarea maxLength={1000} value={config.notes || ''} onChange={e => setConfig({
              ...config,
              notes: e.target.value
            })} /></AppLabel></fieldset>}
      <div className="details-actions">{editing ? <><AppButton className="primary" disabled={!name.trim() || !target.trim()}>{creating ? 'Add to workout' : 'Apply changes'}</AppButton></> : <AppButton type="button" onClick={onClose}>Close</AppButton>}</div>
    </form>
  </DialogContent></Dialog>;
}
