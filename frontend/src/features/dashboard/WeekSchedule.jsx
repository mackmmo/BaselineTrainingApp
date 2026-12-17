import { daySessions, shiftWeek } from '../calendar/dayOrder.js';
import React from 'react';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import { Button } from '../../components/ui/button.jsx';
import { formatDuration, sessionMinutes, dayDuration, weeklyShares } from '../../lib/duration.js';
import { weekDates } from './homeData.js';

export function WeekSchedule({
  completedId,
  selectedDate,
  selectDate,
  dayRef,
  sessions,
  assessments = [],
  today,
  busy,
  renderDay,
  onEditDay,
}) {
  const days = weekDates(selectedDate).map((date) => ({
    date,
    sessions: daySessions(sessions, date),
  }));
  const totals = days.map((day) => day.sessions.reduce((sum, s) => sum + sessionMinutes(s), 0));
  // Each ring represents a share of the displayed week, including planned time for unfinished days.
  const shares = weeklyShares(totals);
  const selected = days.find((day) => day.date === selectedDate);
  const total = dayDuration(selected.sessions);
  const dayLabel = (date) =>
    new Date(date + 'T12:00:00Z').toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    });
  const dateLabel = (date) =>
    new Date(date + 'T12:00:00Z').toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    });
  return (
    <section aria-label="Week schedule" className="week-strip">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-1">
        <p className="eyebrow m-0">Week Schedule</p>
        <div className="flex items-center">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Previous week"
            onClick={() => selectDate(shiftWeek(selectedDate, -1))}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="px-1 text-xs"
            aria-label="Go to today"
            title="Go to today"
            onClick={() => selectDate(today)}
          >
            {days.some((d) => d.date === today)
              ? 'This Week'
              : dateLabel(days[0].date) + ' – ' + dateLabel(days[6].date)}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Next week"
            onClick={() => selectDate(shiftWeek(selectedDate, 1))}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
      <div className="week-strip-tabs" role="group" aria-label="Days of the week">
        {days.map((day, index) => {
          const weekday = new Date(day.date + 'T12:00:00Z').toLocaleDateString(undefined, {
            weekday: 'short',
            timeZone: 'UTC',
          });
          const tests = assessments.filter((a) => a.date === day.date).length;
          const missing = day.sessions.some((s) => sessionMinutes(s) === 0);
          const pulse = day.sessions.some((s) => s.id === completedId && s.status === 'completed');
          return (
            <Button
              key={index}
              style={{ '--day-delay': index * 115 + 'ms' }}
              onClick={() => selectDate(day.date)}
              type="button"
              variant="ghost"
              className="week-strip-day"
              aria-label={`${weekday} ${dateLabel(day.date)}, ${day.sessions.length ? `${formatDuration(totals[index])}${missing ? ', some durations not set' : ''}` : tests ? '' : 'no sessions'}${tests ? (day.sessions.length ? ', ' : '') + tests + (tests === 1 ? ' assessment' : ' assessments') : ''}`}
              aria-pressed={day === selected}
              aria-current={day.date === today ? 'date' : undefined}
            >
              <span className="week-strip-weekday">{weekday}</span>
              <span className="week-strip-ring" data-completed={pulse || undefined}>
                {/* Replay the wave on week changes, keeping the day button and its focus intact. */}
                <svg
                  key={day.date}
                  viewBox="0 0 40 40"
                  className="size-full"
                  aria-hidden="true"
                  fill="none"
                  strokeWidth="3.25"
                >
                  <circle cx="20" cy="20" r="17" stroke="currentColor" opacity=".15" />
                  <circle
                    className="week-strip-arc"
                    cx="20"
                    cy="20"
                    r="17"
                    stroke="var(--arc)"
                    pathLength="100"
                    strokeDasharray="100 100"
                    strokeDashoffset={100 - 100 * shares[index]}
                    opacity={totals[index] > 0 ? 1 : 0}
                    strokeLinecap="round"
                    transform="rotate(-90 20 20)"
                  />
                </svg>
                <span>{Number(day.date.slice(-2))}</span>
              </span>
              <span
                className={`week-strip-dot ${day.date === today ? 'is-today' : ''}`}
                aria-hidden="true"
              />
            </Button>
          );
        })}
      </div>
      <div
        ref={dayRef}
        tabIndex={-1}
        className="mt-3 scroll-mt-20 border-t pt-2 focus:outline-none"
        aria-label={dayLabel(selected.date)}
        role="region"
      >
        <div className="flex items-center justify-between gap-2">
          <span aria-live="polite" className="text-sm font-medium">
            {dayLabel(selected.date)}
          </span>
          {onEditDay && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => onEditDay(selected.date)}
            >
              Edit
            </Button>
          )}
        </div>
        {renderDay(selected.date)}
        {total && (
          <div
            className="flex items-center justify-between gap-2 border-t py-2 text-sm font-semibold"
            aria-live="polite"
          >
            <span>{total.label}</span>
            <span className="tabular-nums">{total.value}</span>
          </div>
        )}
      </div>
    </section>
  );
}
