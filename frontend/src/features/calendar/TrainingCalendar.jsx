import {CycleOverview} from './CycleOverview.jsx';
import {Segments} from '../dashboard/Segments.jsx';
import React, { useMemo, useContext, createContext } from 'react';
import { Calendar, CalendarDayButton } from '../../components/ui/calendar.jsx';
import { Button } from '../../components/ui/button.jsx';
import { blocksOnDate, blockColor } from './calendarBlocks.js';
import { dayActivities } from './dayOrder.js';
import { protocols } from '../assessments/Assessments.jsx';
const keyOf = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const CalendarData = createContext(null);
function TrainingDay({
  day,
  modifiers,
  ...props
}) {
  const {
      sessions,
      assessments,
      cycles
    } = useContext(CalendarData),
    key = keyOf(day.date);
  const items = dayActivities(sessions, assessments, key),
    blocks = blocksOnDate(cycles, key);
  return <CalendarDayButton day={day} modifiers={modifiers} {...props} className="training-day min-w-0 aspect-auto h-20 md:h-24 items-stretch justify-start gap-1 p-1 [&>span]:text-xs [&>span]:opacity-100" title={items.map(x => x.kind === 'assessment' ? `Assessment: ${protocols[x.record.protocol]}` : x.record.name).join(' · ')}>
  <span className="training-day-number">{day.date.getDate()}</span>
  {blocks.slice(0, 2).map(b => <span key={b.id} className="training-day-cycle" style={{
      background: blockColor(b)
    }} title={b.name} />)}
  <span className="training-day-events">{items.slice(0, 3).map(item => <span key={item.key} className="training-day-event">{item.kind === 'assessment' ? `Test: ${protocols[item.record.protocol]}` : item.record.name}</span>)}{items.length > 3 && <span className="training-day-event">+{items.length - 3} more</span>}</span>
 </CalendarDayButton>;
}
export function TrainingCalendar({
  month,
  setMonth,
  selected,
  onPick,
  sessions,
  assessments,
  cycles,
  calendarTab,
  view,setView,onOpenMonth,
  cycleRange,
  rangeAnchor
}) {
  const value = useMemo(() => ({
    sessions,
    assessments,
    cycles
  }), [sessions, assessments, cycles]);
  const range = calendarTab === 'cycles' && cycleRange ? {
    from: new Date(cycleRange.start + 'T12:00:00'),
    to: new Date(cycleRange.end + 'T12:00:00')
  } : undefined;
  return <section className="training-calendar"><div className="training-calendar-toolbar"><Button variant="outline" size="sm" onClick={() => {
        const d = new Date();
        setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
        if(view==='month')onPick(keyOf(d));
      }}>Today</Button>
      <div className="min-w-0 w-60">
       <Segments label="Calendar view" options={{month:'Month',quarter:'3 months',year:'Year'}} value={view} onChange={setView}/>
      </div>
    </div>
 {view!=='month'?<CycleOverview view={view} month={month} setMonth={setMonth} onOpen={onOpenMonth} cycles={cycles}/>:<>
 {calendarTab==='cycles'&&<p role="status" className="text-sm mb-2 min-[701px]:hidden">{rangeAnchor?'Select the cycle end date.':'Select the cycle start date.'}</p>}
 <CalendarData.Provider value={value}><Calendar mode={range ? 'range' : 'single'} selected={range || (selected ? new Date(selected + 'T12:00:00') : undefined)} month={month} onMonthChange={setMonth} onDayClick={date => onPick(keyOf(date))} weekStartsOn={1} components={{
        DayButton: TrainingDay
      }} classNames={{
        button_previous: 'size-8 p-0',
        button_next: 'size-8 p-0',
        month_caption: 'flex h-8 items-center justify-center',
        week: 'flex w-full mt-1',
        day: 'relative w-full min-w-0 border border-border/50 rounded-md p-0 text-center',
        month: 'flex w-full flex-col gap-2'
      }} /></CalendarData.Provider></>}
 </section>;
}
