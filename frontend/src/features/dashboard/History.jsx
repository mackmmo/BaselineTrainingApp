import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Button } from '../../components/ui/button.jsx';
import { Segments } from './Segments.jsx';
import { historyEntries } from './historyData.js';

const kinds = { climbing: 'Climbing', workouts: 'Workout', exercises: 'Exercise', climbs: 'Climb' };
export function History({ sessions, range, onInspect, onDelete, busy }) {
  const [filter, setFilter] = useState('all'),
    [limit, setLimit] = useState(8);
  const rows = historyEntries(sessions, filter);
  return (
    <>
      <h2>History</h2>
      <p className="muted">{range.label}</p>
      <Segments
        label="History entries"
        options={{ all: 'All', workouts: 'Workouts', exercises: 'Exercises' }}
        value={filter}
        onChange={(value) => {
          setFilter(value);
          setLimit(8);
        }}
      />
      {!rows.length && (
        <p className="py-3 text-sm text-muted-foreground">No matching entries in this period.</p>
      )}
      <div className="compact-history">
        {rows.slice(0, limit).map(({ session: s, kind, title, detail, workoutId }, index) => (
          <article key={s.id + '-' + kind + '-' + index}>
            <Button
              variant="ghost"
              className="h-auto min-w-0 flex-1 items-start flex-col gap-1 px-1 text-left whitespace-normal break-words"
              disabled={busy}
              onClick={() => onInspect(s.id, workoutId)}
            >
              <strong className="max-w-full font-semibold">{title}</strong>
              <small className="max-w-full font-normal">
                {s.date} · {kinds[kind]} · {detail}
              </small>
            </Button>
            {kind === 'climbing' && (
              <Button
                variant="ghost"
                size="icon"
                disabled={busy}
                aria-label={'Delete ' + s.name + ' on ' + s.date}
                onClick={() => onDelete(s)}
              >
                <Trash2 />
              </Button>
            )}
          </article>
        ))}
      </div>
      {limit < rows.length && (
        <Button variant="outline" size="sm" onClick={() => setLimit((n) => n + 8)}>
          Show more
        </Button>
      )}
    </>
  );
}
