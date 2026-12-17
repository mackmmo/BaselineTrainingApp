import { prescriptionSummary } from './prescription.js';
import { AppButton, AppLabel, AppInput, AppSelect, Disclosure } from '../../components/app-ui.jsx';
import React, { useState } from 'react';
import { presets } from './presets.js';
const groups = [
  'All',
  'Climbing',
  'General strength',
  'Elbow',
  'Shoulder',
  'Knee',
  'Hangboard strength',
  'Hangboard endurance',
  'Campus board',
];
export function PresetLibrary({ onAdd, onNew, exerciseCount, onReview }) {
  const [group, setGroup] = useState('All');
  const [search, setSearch] = useState('');
  const visible = presets.filter(
    (p) =>
      (group === 'All' || p.group === group) &&
      [p.name, p.group, p.equipment, ...p.exercises.map((x) => x.name)]
        .join(' ')
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  return (
    <section className="preset-library">
      <div className="preset-heading">
        <h2>
          Exercise library <small className="muted">{visible.length}</small>
        </h2>
        <AppButton onClick={onNew}>New workout</AppButton>
      </div>
      <div className="workout-draft-bar">
        <span role="status" aria-live="polite">
          {exerciseCount} exercises in workout
        </span>
        <AppButton onClick={onReview}>Review workout</AppButton>
      </div>
      <div className="preset-controls">
        <AppLabel>
          Search
          <AppInput
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Exercises or equipment"
          />
        </AppLabel>
        <AppLabel>
          Category
          <AppSelect value={group} onChange={(e) => setGroup(e.target.value)}>
            {groups.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </AppSelect>
        </AppLabel>
      </div>
      <div className="preset-grid">
        {visible.map((p) => (
          <article className="preset-card" key={p.id}>
            <p className="eyebrow">
              {p.group} · {p.minutes} MIN{p.estimated ? ' EST.' : ''}
            </p>
            <h3>{p.name}</h3>
            <Disclosure>
              <summary>Exercises ({p.exercises.length})</summary>
              {p.equipment && <p className="muted">{p.equipment}</p>}
              {p.note && <p>{p.note}</p>}
              <ul>
                {p.exercises.map((x) => (
                  <li key={x.name}>
                    <strong>{x.name}</strong>
                    <small>{prescriptionSummary(x)}</small>
                    <AppButton
                      type="button"
                      aria-label={`Add ${x.name} to workout`}
                      onClick={() => onAdd([x])}
                    >
                      Add exercise
                    </AppButton>
                  </li>
                ))}
              </ul>
              <p className="preset-source">
                {p.sourceUrl ? (
                  <a href={p.sourceUrl} target="_blank" rel="noreferrer">
                    {p.source}
                  </a>
                ) : (
                  p.source
                )}
              </p>
            </Disclosure>
            <AppButton onClick={() => onAdd(p.exercises)}>
              {p.exercises.length === 1 ? 'Add exercise' : 'Add all'}
            </AppButton>
          </article>
        ))}
      </div>
      {!visible.length && (
        <p className="empty">
          No matching exercises.{' '}
          <AppButton
            className="text-button"
            onClick={() => {
              setSearch('');
              setGroup('All');
            }}
          >
            Clear filters
          </AppButton>
        </p>
      )}
    </section>
  );
}
