import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { WeekSchedule } from '../src/features/dashboard/WeekSchedule.jsx';
import { Button } from '../src/components/ui/button.jsx';
import { TooltipProvider } from '../src/components/ui/tooltip.jsx';
import { weekDates } from '../src/features/dashboard/homeData.js';
import '../src/styles/theme.css';

const date = new Date();
const today = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const days = weekDates(today);
const sessions = [
  [0, 'Finger strength', 45, 'training'],
  [1, 'Indoor bouldering', 90, 'climbing'],
  [2, 'Shoulder PT', 20, 'training'],
  [3, 'Strength', 60, 'training'],
  [4, 'Indoor rope climbing', 150, 'climbing'],
  [4, 'Recovery', 15, 'training'],
  [6, 'Outdoor sport climbing', 240, 'climbing'],
].map(([day, name, minutes, kind], index) => ({
  id: index + 1,
  date: days[day],
  name,
  minutes,
  kind,
  status: 'planned',
  exercises: [],
  results: [],
  ...(kind === 'climbing'
    ? {
        climbing_location: day === 6 ? 'outdoor' : 'indoor',
        climbing_type: day === 6 ? 'sport' : day === 1 ? 'bouldering' : 'rope',
        climbs: [],
      }
    : { workouts: [{ id: index + 1, name, minutes, exercises: [], results: [] }] }),
}));
function Preview() {
  const [selected, select] = useState(today);
  const [replay, setReplay] = useState(0);
  const [completed, setCompleted] = useState(null);
  const rows = sessions.map((row) =>
    row.id === completed
      ? { ...row, status: 'completed', actual_minutes: Math.round(row.minutes * 0.6) }
      : row,
  );
  const selectedRows = rows.filter((row) => row.date === selected);
  return (
    <TooltipProvider>
      <main className="mx-auto max-w-2xl p-4 sm:p-8">
        <div className="mb-4 flex items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">Local preview · sample sessions</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setCompleted(null);
              select(today);
              setReplay((n) => n + 1);
            }}
          >
            Replay
          </Button>
        </div>
        <section className="rounded-xl border bg-card p-4 sm:p-5">
          <WeekSchedule
            key={replay}
            sessions={rows}
            today={today}
            selectedDate={selected}
            selectDate={select}
            completedId={completed}
            renderDay={() =>
              selectedRows.map((row) => (
                <div key={row.id} className="flex items-center justify-between py-3">
                  <strong>{row.name}</strong>
                  <Button
                    size="sm"
                    disabled={row.status === 'completed'}
                    onClick={() => setCompleted(row.id)}
                  >
                    {row.status === 'completed' ? 'Completed' : 'Complete'}
                  </Button>
                </div>
              ))
            }
          />
        </section>
      </main>
    </TooltipProvider>
  );
}
createRoot(document.getElementById('root')).render(<Preview />);
