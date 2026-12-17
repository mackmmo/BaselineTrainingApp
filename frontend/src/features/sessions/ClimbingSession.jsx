import React from 'react';
import { WallCrawlTimer } from './WorkoutTimer.jsx';
import { RouteTagList } from './RouteTagPicker.jsx';
import { sessionDuration, sessionMinutes } from '../../lib/duration.js';
import { boards } from './boards.js';
import { outcomeLabel } from './climbingLog.js';
import { scopeSummary } from './climbingScopes.js';

export const climbingTypes = {
  bouldering: 'Bouldering',
  rope: 'Rope climbing',
  sport: 'Sport',
  trad: 'Trad',
};

export function climbingLabel(session) {
  const board = boards[session.board_type];
  if (board) return board;

  const locations = { indoor: 'Gym', outdoor: 'Outdoor' };
  const location = locations[session.climbing_location] || 'Location undecided';
  return `${location} · ${climbingTypes[session.climbing_type] || ''}`;
}

function ClimbList({ climbs, completed }) {
  if (!climbs?.length) {
    return completed ? (
      <p className="text-sm text-muted-foreground">No routes or grades logged.</p>
    ) : null;
  }

  return (
    <ul className="space-y-2">
      {climbs.map((climb, index) => (
        <li key={index} className="break-words border-b py-2 text-sm">
          <strong>{climb.name || 'Unnamed climb'}</strong>
          <div>
            {climb.grade} ({climb.grade_system.toUpperCase()}) · {outcomeLabel(climb.outcome)}
          </div>
          <RouteTagList tags={climb.tags} />
        </li>
      ))}
    </ul>
  );
}

export function ClimbingDetails({ session, showType = true, busy }) {
  const runningWallCrawl = !showType && session.status === 'in_progress'
    && session.climbing_scope === 'wall-crawl';

  return (
    <div className="space-y-3">
      {showType && (
        <p className="text-sm">
          {climbingLabel(session)}
          {sessionMinutes(session) > 0 && ` · ${sessionDuration(session)}`}
          {session.effort && ` · RPE ${session.effort}`}
        </p>
      )}
      {session.scope_name && (
        <div className="rounded-md bg-muted px-3 py-2 text-sm">
          {showType && session.name !== session.scope_name && (
            <strong className="block">{session.scope_name}</strong>
          )}
          {scopeSummary(session.climbing_type, session.scope_params)}
        </div>
      )}
      {runningWallCrawl && <WallCrawlTimer key={session.id} session={session} disabled={busy} />}
      <ClimbList climbs={session.climbs} completed={session.status === 'completed'} />
      {showType && session.notes && (
        <p className="text-sm whitespace-pre-wrap">{session.notes}</p>
      )}
    </div>
  );
}
