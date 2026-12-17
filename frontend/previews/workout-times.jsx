import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { presets } from '../src/features/workouts/presets.js';
import { Button } from '../src/components/ui/button.jsx';
import { Input } from '../src/components/ui/input.jsx';
import { NativeSelect, NativeSelectOption } from '../src/components/ui/native-select.jsx';
import { formatDuration } from '../src/lib/duration.js';
import '../src/styles/theme.css';

const key = 'baseline-workspace-duration-review-v1';
function Review() {
  const [edits, setEdits] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key)) || {};
    } catch {
      return {};
    }
  });
  const [query, setQuery] = useState(''),
    [group, setGroup] = useState('All'),
    [notice, setNotice] = useState('');
  const groups = ['All', ...new Set(presets.map((p) => p.group))];
  const changed = presets.filter(
    (p) => edits[p.id] !== undefined && Number(edits[p.id]) !== p.minutes,
  );
  const invalid = changed.some(
    (p) =>
      !Number.isInteger(Number(edits[p.id])) ||
      Number(edits[p.id]) < 1 ||
      Number(edits[p.id]) > 1440,
  );
  function edit(id, value) {
    const next = { ...edits, [id]: value };
    setEdits(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setNotice('Draft saved in this browser.');
    } catch {
      setNotice('Browser storage unavailable. Export your corrections before closing.');
    }
  }
  function download() {
    const data = {
      workouts: changed.map((p) => ({
        id: p.id,
        name: p.name,
        original_minutes: p.minutes,
        minutes: Number(edits[p.id]),
      })),
    };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2) + '\n'], { type: 'application/json' }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = 'workout-time-corrections.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <main className="mx-auto max-w-4xl p-4 sm:p-8 space-y-4">
      <header className="space-y-2">
        <p className="text-xs text-muted-foreground">Workspace review · preset library</p>
        <h1 className="text-2xl font-semibold">Workout times</h1>
        <p className="text-sm text-muted-foreground">
          Review planning estimates against the exercise directions. Edits stay in this browser; the
          app and source files are unchanged.
        </p>
      </header>
      <div className="flex flex-wrap gap-2">
        <Input
          aria-label="Search workouts"
          placeholder="Search workouts"
          className="flex-1 min-w-40"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <NativeSelect
          aria-label="Category"
          value={group}
          onChange={(e) => setGroup(e.target.value)}
        >
          {groups.map((g) => (
            <NativeSelectOption key={g}>{g}</NativeSelectOption>
          ))}
        </NativeSelect>
        <Button onClick={download} disabled={!changed.length || invalid}>
          Export corrections ({changed.length})
        </Button>
      </div>
      <p role="status" className="text-xs text-muted-foreground">
        {invalid
          ? 'Use whole minutes between 1 and 1440.'
          : notice || `${presets.length} presets · ${changed.length} changed`}
      </p>
      <div className="rounded-lg border divide-y bg-card">
        {presets
          .filter(
            (p) =>
              (group === 'All' || p.group === group) &&
              `${p.name} ${p.exercises.map((e) => e.name).join(' ')}`
                .toLowerCase()
                .includes(query.toLowerCase()),
          )
          .map((p) => {
            const value = edits[p.id] ?? p.minutes,
              isChanged = Number(value) !== p.minutes;
            return (
              <article key={p.id} className="p-3 sm:p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-sm font-semibold">{p.name}</h2>
                    <p className="text-xs text-muted-foreground">
                      {p.group} · Current: {formatDuration(p.minutes)}
                      {p.estimated ? ' · estimate' : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-xs">
                      Minutes
                      <Input
                        aria-label={`Minutes for ${p.name}`}
                        type="number"
                        min="1"
                        max="1440"
                        step="1"
                        value={value}
                        className="mt-1 w-24"
                        onChange={(e) => edit(p.id, e.target.value)}
                      />
                    </label>
                    {isChanged && (
                      <Button variant="ghost" size="sm" onClick={() => edit(p.id, p.minutes)}>
                        Reset
                      </Button>
                    )}
                  </div>
                </div>
                <details className="text-sm">
                  <summary className="cursor-pointer text-muted-foreground">
                    Directions · {p.exercises.length} exercises
                  </summary>
                  <ul className="mt-2 space-y-2">
                    {p.exercises.map((e, i) => (
                      <li key={i}>
                        <strong className="font-medium">{e.name}</strong>
                        <p className="text-muted-foreground">{e.target}</p>
                      </li>
                    ))}
                  </ul>
                  {p.note && <p className="mt-2 text-xs text-muted-foreground">{p.note}</p>}
                </details>
              </article>
            );
          })}
      </div>
    </main>
  );
}
if (import.meta.env.DEV) createRoot(document.getElementById('root')).render(<Review />);
