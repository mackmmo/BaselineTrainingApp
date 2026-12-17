import { useState, useEffect } from 'react';
import { presets } from './presets.js';
import { api } from '../../lib/api.js';

// The same prescription can appear in multiple presets. Keep the first within each category.
const presetExercises = presets.flatMap((preset) =>
  preset.exercises.map((exercise, index) => ({
    ...exercise,
    key: `${preset.id}-${index}`,
    variant: preset.name,
    group: preset.group,
    note: preset.note,
    source: preset.source,
  })),
);
const uniquePresets = presetExercises.filter(
  (exercise, index, exercises) =>
    exercises.findIndex(
      (candidate) =>
        candidate.name === exercise.name &&
        candidate.target === exercise.target &&
        candidate.group === exercise.group,
    ) === index,
);
const presetCategories = ['All', ...new Set(uniquePresets.map((exercise) => exercise.group))];

export function useExerciseLibrary() {
  const [source, setSource] = useState('Presets');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [savedExercises, setSavedExercises] = useState(null);
  const [libraryError, setLibraryError] = useState('');
  const [reloadCount, setReloadCount] = useState(0);

  function selectSource(nextSource) {
    if (source === nextSource) return;
    setSavedExercises(null);
    setLibraryError('');
    setSource(nextSource);
  }

  useEffect(() => {
    if (source === 'Presets') return;
    let isCurrentRequest = true;
    setSavedExercises(null);
    setLibraryError('');
    api(source === 'Mine' ? 'exercises/' : 'exercises/shared/')
      .then((records) => {
        if (isCurrentRequest)
          setSavedExercises(
            records.map((record) => ({
              ...record.exercise,
              key: record.id,
              record,
              variant:
                '@' + record.creator + (source === 'Mine' && record.is_shared ? ' · Shared' : ''),
            })),
          );
      })
      .catch((error) => {
        if (isCurrentRequest) setLibraryError(error.message);
      });
    return () => {
      isCurrentRequest = false;
    };
  }, [source, reloadCount]);

  async function saveLibraryExercise(exercise, isShared, ownedExerciseId) {
    // Only library rows carry the record and display fields.
    const payload = { ...exercise };
    delete payload.record;
    delete payload.key;
    delete payload.variant;
    await api(
      ownedExerciseId ? `exercises/${ownedExerciseId}/` : 'exercises/',
      ownedExerciseId ? 'PUT' : 'POST',
      {
        exercise: payload,
        is_shared: isShared,
      },
    );
    if (source === 'Mine') setReloadCount((count) => count + 1);
    else selectSource('Mine');
  }

  const visibleExercises =
    source === 'Presets'
      ? uniquePresets.filter(
          (exercise) => selectedCategory === 'All' || exercise.group === selectedCategory,
        )
      : (savedExercises ?? []);
  let emptyMessage = '';
  if (source !== 'Presets' && !visibleExercises.length) {
    if (libraryError) emptyMessage = libraryError;
    else if (!savedExercises) emptyMessage = 'Loading…';
    else emptyMessage = source === 'Mine' ? 'No saved exercises.' : 'No shared exercises yet.';
  }
  return {
    source,
    selectSource,
    presetCategories,
    selectedCategory,
    setSelectedCategory,
    visibleExercises,
    emptyMessage,
    saveLibraryExercise,
  };
}
