import { dateKey } from '../../lib/dates.js';
import { monthStart } from './cycleOverview.js';

export function initialSchedule(now = new Date()) {
  return {
    month: monthStart(now),
    selected: null,
    cycleId: '',
    goalDraft: null,
    ...dayView,
  };
}

// Return to the day list without losing the selected date or the cycle filter.
const dayView = {
  view: 'month',
  tab: 'day',
  mobileDetail: false,
  planning: false,
  cycleMode: 'manage',
  cycleRange: null,
  rangeAnchor: null,
};

function monthOf(date) {
  return monthStart(new Date(date + 'T12:00:00'));
}

// A selection can belong to the previous month after paging the calendar.
export function scheduleDate({ selected, month, view }, action) {
  const first = dateKey(monthStart(month));
  const sameMonth = selected?.startsWith(first.slice(0, 7));
  return sameMonth && (view === 'month' || action === 'goal') ? selected : first;
}

function pickDay(state, date, mobile) {
  const next = { ...state, selected: date, planning: false };
  if (state.tab !== 'cycles' || state.cycleMode === 'manage') {
    return {
      ...next,
      tab: 'day',
      mobileDetail: mobile && state.tab === 'day' ? true : state.mobileDetail,
    };
  }

  // Keep the calendar visible between taps. ISO date keys sort chronologically.
  const anchor = state.rangeAnchor;
  if (!anchor) {
    return { ...next, rangeAnchor: date, cycleRange: { start: date, end: date } };
  }
  const [start, end] = [anchor, date].sort();
  return {
    ...next,
    rangeAnchor: null,
    cycleRange: { start, end },
    mobileDetail: mobile || state.mobileDetail,
  };
}

export function schedulerReducer(state, action) {
  switch (action.type) {
    case 'reset':
      return initialSchedule(action.now);
    case 'enter':
      return { ...state, ...dayView, selected: state.selected ?? action.today };
    case 'editDay':
      return {
        ...state,
        ...dayView,
        cycleId: '',
        selected: action.date,
        month: monthOf(action.date),
        mobileDetail: action.mobile,
      };
    case 'selectDate':
      return { ...state, selected: action.date };
    case 'month':
      return { ...state, month: action.month };
    case 'view':
      return { ...state, ...dayView, view: action.view };
    case 'openMonth':
      return { ...state, ...dayView, month: action.month, selected: dateKey(action.month) };
    case 'filter':
      return action.cycle
        ? {
            ...state,
            cycleId: String(action.cycle.id),
            selected: action.cycle.start,
            month: monthOf(action.cycle.start),
          }
        : { ...state, cycleId: '' };
    case 'schedule': {
      const date = scheduleDate(state, action.choice);
      if (action.choice === 'goal') return { ...state, goalDraft: { date } };
      const cycles = action.choice === 'cycles';
      return {
        ...state,
        ...dayView,
        selected: date,
        mobileDetail: true,
        tab: cycles ? 'cycles' : 'day',
        planning: cycles ? false : action.choice,
      };
    }
    case 'planning':
      return { ...state, planning: action.mode };
    case 'pick':
      return pickDay(state, action.date, action.mobile);
    case 'cycleMode':
      return { ...state, cycleMode: action.mode };
    case 'pickDates':
      return { ...state, mobileDetail: false };
    case 'range':
      return {
        ...state,
        cycleRange: action.range,
        rangeAnchor: null,
        month: action.range ? monthOf(action.range.start) : state.month,
      };
    case 'goal':
      return { ...state, goalDraft: action.goal };
    case 'savedGoal':
      return action.date
        ? {
            ...state,
            ...dayView,
            goalDraft: null,
            selected: action.date,
            month: monthOf(action.date),
            mobileDetail: true,
          }
        : { ...state, goalDraft: null };
    default:
      throw new Error('Unknown scheduler action ' + action.type);
  }
}
