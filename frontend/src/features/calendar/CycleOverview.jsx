import { goalMarkers } from './goals.js';
import { Flag } from 'lucide-react';
import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '../../components/ui/button.jsx';
import { blockColor } from './calendarBlocks.js';
import { monthStart, overviewMonths } from './cycleOverview.js';

const label = (date, annual = false) =>
  date.toLocaleDateString(
    'en-US',
    annual ? { month: 'short' } : { month: 'short', year: 'numeric' },
  );
export function CycleOverview({ month, view, cycles, goals, onGoal, setMonth, onOpen }) {
  const annual = view === 'year';
  const layers = [...cycles, ...goalMarkers(goals)];
  const months = overviewMonths(month, view, layers);
  const visible = layers.filter((c) => months.some((m) => m.spans.some((s) => s.cycle === c)));
  const move = (step) => setMonth(monthStart(month, step * months.length));
  return (
    <section aria-label="Training cycle overview">
      <div className="flex items-center justify-between py-1">
        <Button
          variant="ghost"
          size="icon"
          aria-label={annual ? 'Previous year' : 'Previous 3 months'}
          onClick={() => move(-1)}
        >
          <ChevronLeft />
        </Button>
        <strong aria-live="polite">
          {annual ? month.getFullYear() : label(months[0].month) + ' – ' + label(months[2].month)}
        </strong>
        <Button
          variant="ghost"
          size="icon"
          aria-label={annual ? 'Next year' : 'Next 3 months'}
          onClick={() => move(1)}
        >
          <ChevronRight />
        </Button>
      </div>
      <div
        className={
          annual
            ? 'divide-y'
            : 'grid gap-3 grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))]'
        }
      >
        {months.map(({ month: date, start, count, offset, spans }) => (
          <button
            type="button"
            key={start}
            aria-label={
              'Open ' +
              label(date) +
              (spans.length
                ? ', ' +
                  spans
                    .map(
                      (s) =>
                        (s.cycle.marker === 'period'
                          ? 'Performance period '
                          : s.cycle.marker === 'goal'
                            ? 'Goal '
                            : '') + s.cycle.name,
                    )
                    .join(', ')
                : '')
            }
            onClick={() => onOpen(date)}
            className={
              'w-full rounded-md hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring ' +
              (annual
                ? 'flex items-center gap-2 py-1 min-h-8 px-1 text-left'
                : 'border p-2 text-center')
            }
          >
            <span className="block w-auto min-w-9 text-sm font-semibold">
              {label(date, annual)}
            </span>
            {annual ? (
              <span
                className="grid flex-1 gap-y-0.5 rounded bg-muted py-1"
                style={{ gridTemplateColumns: 'repeat(31,1fr)' }}
              >
                {spans.map(({ cycle, from, to }, i) => (
                  <span
                    key={cycle.id}
                    title={cycle.name}
                    className={
                      cycle.marker === 'goal'
                        ? 'block size-2 rotate-45 justify-self-center'
                        : 'block h-2 rounded-sm'
                    }
                    style={{
                      background: blockColor(cycle),
                      gridColumn: from + ' / ' + (to + 1),
                      gridRow: i + 1,
                    }}
                  />
                ))}
                {!spans.length && <span className="h-2" />}
              </span>
            ) : (
              <span className="mt-2 grid grid-cols-7 gap-y-1 text-xs tabular-nums">
                {Array.from('MTWTFSS', (name, i) => (
                  <span key={i} className="text-muted-foreground">
                    {name}
                  </span>
                ))}
                {Array.from({ length: count }, (_, i) => {
                  const active = spans.filter((s) => s.from <= i + 1 && s.to >= i + 1);
                  return (
                    <span
                      key={i}
                      className="min-h-6"
                      style={{ gridColumn: i === 0 ? offset + 1 : undefined }}
                    >
                      {i + 1}
                      {active.map(({ cycle, from, to }) => (
                        <span
                          key={cycle.id}
                          className={
                            cycle.marker === 'goal'
                              ? 'mx-auto mt-px block size-1.5 rotate-45'
                              : 'mt-px block h-1'
                          }
                          style={{
                            background: blockColor(cycle),
                            borderRadius:
                              from === i + 1 ? '4px 0 0 4px' : to === i + 1 ? '0 4px 4px 0' : '0',
                          }}
                        />
                      ))}
                    </span>
                  );
                })}
              </span>
            )}
          </button>
        ))}
      </div>
      <div className="mt-3 space-y-2 border-t pt-3 text-xs">
        {visible.length ? (
          visible.map((c) =>
            c.goal ? (
              <Button
                variant="ghost"
                size="sm"
                key={c.id}
                onClick={() => onGoal(c.goal)}
                className="flex h-auto w-full flex-wrap justify-start gap-2 px-0 text-xs whitespace-normal text-left"
              >
                {c.marker === 'goal' ? (
                  <Flag className="size-3 fill-amber-400 text-amber-700" />
                ) : (
                  <span className="h-1 w-3 rounded bg-violet-600" />
                )}
                <strong className="min-w-0 break-words">
                  {c.marker === 'goal' ? 'Goal' : 'Performance'} · {c.name}
                </strong>
                <span className="ml-auto font-normal">
                  {c.start}
                  {c.marker === 'period' && ' – ' + c.end}
                </span>
              </Button>
            ) : (
              <div className="flex items-center gap-2" key={c.id}>
                <span
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ background: blockColor(c) }}
                />
                <strong className="min-w-0 break-words">{c.name}</strong>
                <span className="ml-auto shrink-0 text-muted-foreground">
                  {c.start} – {c.end}
                </span>
              </div>
            ),
          )
        ) : (
          <p className="text-muted-foreground">No cycles or goals in this period.</p>
        )}
      </div>
    </section>
  );
}
