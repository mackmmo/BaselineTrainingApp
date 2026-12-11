import {AppAlert} from '../../components/app-ui.jsx';
import {AppButton,AppLabel,AppInput} from '../../components/app-ui.jsx';
import React, { useState } from 'react';
import { api } from '../../lib/api.js';
import { blockColor } from './calendarBlocks.js';
export function BlockManager({
  cycles,
  onChanged,
  range,
  picking,
  onRangeChange
}) {
  const [name, setName] = useState(''),
    [color, setColor] = useState('#687d52'),
    [editing, setEditing] = useState(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  function reset() {
    setName('');
    setColor('#687d52');
    setEditing(null);
    onRangeChange(null);
  }
  return <section className="block-manager"><h2>Cycle planner</h2><form onSubmit={async e => {
      e.preventDefault();
      if (!range || picking) return;
      setBusy(true);
      setError('');
      try {
        await api(editing ? `cycles/${editing}/` : 'cycles/', editing ? 'PATCH' : 'POST', {
          name,
          color,
          ...range
        });
        await onChanged();
        reset();
      } catch (e) {
        setError(e.message);
      } finally {
        setBusy(false);
      }
    }}>
    <p className="range-instruction" role="status">{picking ? 'Choose the end date on the calendar.' : range ? 'Click a day to choose a new range.' : 'Choose the start date on the calendar, then the end date.'}</p>
    {range && <p className="cycle-range"><strong>{range.start}</strong><span>to</span><strong>{range.end}</strong><AppButton type="button" className="text-button" onClick={() => onRangeChange(null)}>Clear</AppButton></p>}
    {error && <AppAlert>{error}</AppAlert>}<AppLabel>Cycle name<AppInput required maxLength={120} value={name} onChange={e => setName(e.target.value)} /></AppLabel><AppLabel className="block-color-label">Color<AppInput type="color" value={color} onChange={e => setColor(e.target.value)} /></AppLabel><div className="actions"><AppButton className="primary" disabled={busy || !range || picking}>{editing ? 'Save cycle' : 'Create cycle'}</AppButton>{editing && <AppButton type="button" disabled={busy} onClick={reset}>Cancel edit</AppButton>}</div>
    </form><div className="block-list"><h3>Cycles</h3>{cycles.map(c => <AppButton key={c.id} className="block-list-item" onClick={() => {
        setName(c.name);
        setColor(blockColor(c));
        setEditing(c.id);
        setError('');
        onRangeChange({
          start: c.start,
          end: c.end
        });
      }}><span className="block-swatch" style={{
          background: blockColor(c)
        }} /><span><strong>{c.name}</strong><small>{c.start} – {c.end}</small></span><span>Edit</span></AppButton>)}{!cycles.length && <p>No cycles yet.</p>}</div></section>;
}
