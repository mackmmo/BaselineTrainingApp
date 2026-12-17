import React from 'react';
import { AppButton, AppCard } from '../../components/app-ui.jsx';
import { protocols, measurements } from '../assessments/Assessments.jsx';
import { scopeSummary } from './climbingScopes.js';

function title(item) {
  const { record, workout, kind } = item;
  if (kind === 'assessment') {
    return (
      [protocols[record.protocol], measurements[record.measurement]].filter(Boolean).join(' · ') ||
      'Assessment'
    );
  }
  return record.scope_name || workout?.name || record.name;
}

export function UpNext({ items, onStart, busy }) {
  if (!items.length) return null;
  const [next, following] = items;
  const { record } = next;
  const prescription =
    record.kind === 'climbing' ? scopeSummary(record.climbing_type, record.scope_params) : '';
  return (
    <AppCard className="panel mt-3" as="section" aria-label="Up next">
      <p className="eyebrow">Up next</p>
      <div className="flex items-center justify-between gap-3">
        <strong className="break-words">{title(next)}</strong>
        {onStart && (
          <AppButton className="primary" disabled={busy} onClick={() => onStart(next)}>
            {record.status === 'in_progress' && !next.workout?.id ? 'Resume' : 'Start'}
          </AppButton>
        )}
      </div>
      {onStart && prescription && <p className="mt-2 text-sm">{prescription}</p>}
      {onStart && next.kind === 'assessment' && (
        <p className="text-sm">
          {[record.grip, record.edge_mm && record.edge_mm + ' mm'].filter(Boolean).join(' · ')}
        </p>
      )}
      {following && <p className="mt-2 text-sm text-muted-foreground">Then · {title(following)}</p>}
    </AppCard>
  );
}
