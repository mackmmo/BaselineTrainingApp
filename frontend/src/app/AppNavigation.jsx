import React from 'react';
import { House, CalendarDays, Dumbbell, LogOut, HeartPulse, UserRound } from 'lucide-react';
import { Button } from '../components/ui/button.jsx';
import { Separator } from '../components/ui/separator.jsx';

const destinations = [
  ['overview', 'Home', House],
  ['calendar', 'Scheduler', CalendarDays],
  ['planner', 'Workouts', Dumbbell],
  ['health', 'Health check', HeartPulse],
  ['profile', 'Profile', UserRound],
];
export function AppNavigation({ page, onNavigate, onSignOut, busy }) {
  const links = (mobile = false) =>
    destinations.map(([key, label, Icon]) => (
      <Button
        key={key}
        type="button"
        className={
          mobile ? 'h-13 flex-col gap-0.5 px-1 py-1 text-xs' : 'w-full justify-start gap-2.5'
        }
        variant={page === key ? 'secondary' : 'ghost'}
        aria-current={page === key ? 'page' : undefined}
        onClick={() => onNavigate(key)}
      >
        <Icon aria-hidden="true" />
        <span>{label}</span>
      </Button>
    ));
  return (
    <>
      <aside className="desktop-navigation" aria-label="Sidebar">
        <Button
          variant="ghost"
          className="navigation-brand"
          onClick={() => onNavigate('overview')}
          aria-label="Baseline home"
        >
          <img src="/baseline-logo.png" alt="" />
          <span>TRAINING</span>
        </Button>
        <Separator />
        <nav aria-label="Main navigation">{links()}</nav>
        <Button variant="ghost" className="navigation-signout" disabled={busy} onClick={onSignOut}>
          <LogOut aria-hidden="true" />
          Sign out
        </Button>
      </aside>
      <header className="mobile-navigation-header">
        <Button
          variant="ghost"
          className="navigation-brand"
          onClick={() => onNavigate('overview')}
          aria-label="Baseline home"
        >
          <img src="/baseline-logo.png" alt="" />
          <span>TRAINING</span>
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Sign out"
          disabled={busy}
          onClick={onSignOut}
        >
          <LogOut />
        </Button>
      </header>
      <nav className="mobile-bottom-navigation" aria-label="Mobile navigation">
        {links(true)}
      </nav>
    </>
  );
}
