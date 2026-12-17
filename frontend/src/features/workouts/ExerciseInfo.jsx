import { Disclosure } from '../../components/app-ui.jsx';
import React from 'react';
import { exerciseGuidance } from './exerciseGuidance.js';
export function ExerciseInfo({ exercise, showConfig = false }) {
  const info = exerciseGuidance(exercise);
  return (
    <>
      {(info.steps.length > 0 || info.equipment || info.note) && (
        <Disclosure className="exercise-howto">
          <summary>How to</summary>
          {info.equipment && (
            <p>
              <strong>Equipment:</strong> {info.equipment}
            </p>
          )}
          {info.steps.length > 0 && (
            <ol>
              {info.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          )}
          {info.note && <p className="muted">{info.note}</p>}
          {info.source && <small>{info.source}</small>}
          {info.sourceUrl && (
            <p>
              <a href={info.sourceUrl} target="_blank" rel="noreferrer">
                Exercise reference
              </a>
            </p>
          )}
        </Disclosure>
      )}
    </>
  );
}
