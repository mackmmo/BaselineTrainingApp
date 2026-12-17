import React, { useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { AppCard, AppButton } from '../../components/app-ui.jsx';
import { Button } from '../../components/ui/button.jsx';
import { Separator } from '../../components/ui/separator.jsx';
import { formatDuration } from '../../lib/duration.js';
import { climbingLabel } from '../sessions/ClimbingSession.jsx';
import { nextSession, futurePlan, sessionActivityTitle } from './homeData.js';
import { WeekSchedule } from './WeekSchedule.jsx';

function nextSessionSummary(session, today) {
  const parts = [session.date];
  if (session.date < today) parts.push('Overdue');
  if (session.date === today) parts.push('Today');

  if (session.kind === 'climbing') {
    parts.push(climbingLabel(session));
    if (session.minutes) parts.push(formatDuration(session.minutes));
  } else {
    const exerciseCount = session.exercises.length;
    parts.push(
      formatDuration(session.minutes),
      `${exerciseCount} ${exerciseCount === 1 ? 'exercise' : 'exercises'}`,
    );
  }
  return parts.join(' · ');
}

export function UpcomingTraining({
  sessions,
  assessments,
  today,
  busy,
  completedId,
  onUnplanned,
  onBegin,
  renderDay,
  onEditDay,
}) {
  const nextPlannedSession = nextSession(sessions);
  const [selectedDate, selectDate] = useState(today);
  const selectedDayRef = useRef(null);

  function scrollToNextSessionDay() {
    selectDate(nextPlannedSession.date);
    requestAnimationFrame(() => {
      selectedDayRef.current?.focus({ preventScroll: true });
      selectedDayRef.current?.scrollIntoView({ block: 'start' });
    });
  }

  const isFutureSession = futurePlan(nextPlannedSession, today);
  const isTodayComplete =
    (!nextPlannedSession || nextPlannedSession.date > today) &&
    sessions.some((session) => session.status === 'completed' && session.date === today);
  return (
    <AppCard className="panel home-next" as="section">
      <div
        className="next-session-clickable"
        onClick={(event) => {
          if (nextPlannedSession && !event.target.closest('button,a,input,select,textarea'))
            scrollToNextSessionDay();
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-x-2">
          <p className="eyebrow">
            {isTodayComplete ? 'Today complete' : isFutureSession ? 'Upcoming' : 'Next Session'}
          </p>
          <Button
            size="sm"
            variant="link"
            className="px-0 text-xs"
            disabled={busy}
            onClick={onUnplanned}
          >
            Unplanned session <Plus aria-hidden="true" />
          </Button>
        </div>
        {nextPlannedSession ? (
          <>
            <div className="home-card-line">
              <div>
                <h2>
                  {isTodayComplete ? 'Next · ' : ''}
                  {sessionActivityTitle(nextPlannedSession)}
                </h2>
                <p>{nextSessionSummary(nextPlannedSession, today)}</p>
              </div>
              <div className="next-session-actions">
                {!isFutureSession && (
                  <AppButton
                    className="primary"
                    disabled={
                      busy ||
                      (nextPlannedSession.kind !== 'climbing' &&
                        !nextPlannedSession.exercises.length)
                    }
                    onClick={() => onBegin(nextPlannedSession)}
                  >
                    {nextPlannedSession.status === 'in_progress' ? 'Resume' : 'Begin'}
                  </AppButton>
                )}
              </div>
            </div>
          </>
        ) : (
          <h2>No upcoming sessions</h2>
        )}
      </div>

      <Separator className="my-4" decorative={false} />

      <WeekSchedule
        completedId={completedId}
        selectedDate={selectedDate}
        selectDate={selectDate}
        dayRef={selectedDayRef}
        assessments={assessments}
        renderDay={renderDay}
        onEditDay={onEditDay}
        sessions={sessions}
        today={today}
        busy={busy}
      />
    </AppCard>
  );
}
