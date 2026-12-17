import React, { useEffect, useId, useState } from 'react';
import { AppInput } from '../../components/app-ui.jsx';
import { api } from '../../lib/api.js';

export function RouteName({ sessionId, label, value, onChange, onSelect }) {
  const id = useId();
  const [open, setOpen] = useState(false),
    [matches, setMatches] = useState([]),
    [active, setActive] = useState(-1);
  useEffect(() => {
    setActive(-1);
    setMatches([]);
    if (!open || !value.trim()) return;
    // Ignore responses for previous searches, even if the request was already sent.
    let current = true;
    const timer = setTimeout(async () => {
      try {
        const rows = await api(
          'sessions/' + sessionId + '/route-names/?q=' + encodeURIComponent(value.trim()),
        );
        if (current) setMatches(rows);
      } catch {
        if (current) setMatches([]);
      }
    }, 180);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [open, value, sessionId]);
  const expanded = open && matches.length > 0;
  function choose(row) {
    setOpen(false);
    onSelect(row);
  }
  function keyDown(event) {
    if (!expanded) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
    }
    if (event.key === 'Enter' && active >= 0) {
      event.preventDefault();
      choose(matches[active]);
    }
    if (['ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault();
      const next =
        event.key === 'ArrowUp'
          ? active <= 0
            ? matches.length - 1
            : active - 1
          : (active + 1) % matches.length;
      setActive(next);
      document.getElementById(id + '-' + next)?.scrollIntoView({ block: 'nearest' });
    }
  }
  return (
    <div className="min-w-0 flex-1">
      <label htmlFor={id} className="mb-1 block text-xs font-medium">
        {label} (optional)
      </label>
      <AppInput
        id={id}
        role="combobox"
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={expanded}
        aria-controls={expanded ? id + '-list' : undefined}
        aria-activedescendant={expanded && active >= 0 ? id + '-' + active : undefined}
        maxLength={120}
        value={value}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={keyDown}
        onChange={(event) => {
          setOpen(true);
          onChange(event.target.value);
        }}
      />
      {expanded && (
        <div
          id={id + '-list'}
          role="listbox"
          aria-label="Previous climbs"
          className="mt-1 max-h-36 overflow-y-auto rounded-md border"
        >
          {matches.map((row, index) => (
            <div
              key={row.name}
              id={id + '-' + index}
              role="option"
              aria-selected={active === index}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(row)}
              className="flex min-h-10 cursor-pointer items-center justify-between gap-2 px-2 text-sm hover:bg-muted aria-selected:bg-muted"
            >
              <span className="break-all">{row.name}</span>
              <strong>{row.grade}</strong>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
