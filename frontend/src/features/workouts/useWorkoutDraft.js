import { useState } from 'react';
import { createWorkoutDraft, exerciseForDraft, workoutPayload } from './workoutDraft.js';
import { confirmAction } from '../../components/ConfirmHost.jsx';
import { api } from '../../lib/api.js';
import { moveItem } from '../calendar/dayOrder.js';

export function useWorkoutDraft(refreshTrainingData) {
  const [draft, setDraft] = useState(createWorkoutDraft);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  function updateDraft(changes) {
    setDraft((current) => ({ ...current, ...changes }));
    setHasUnsavedChanges(true);
    setStatusMessage('');
  }

  async function openWorkout(workout, copyShared = false) {
    if (isSaving || (workout && workout.id === draft.id)) return;
    if (hasUnsavedChanges && !(await confirmAction('Discard unsaved workout changes?'))) return;
    setDraft(createWorkoutDraft(workout, copyShared));
    setHasUnsavedChanges(false);
    setSaveError('');
    setStatusMessage('');
  }

  function addExercise(exercise) {
    updateDraft({ exercises: [...draft.exercises, exerciseForDraft(exercise)] });
  }

  function replaceExercise(index, exercise) {
    updateDraft({
      exercises: draft.exercises.map((current, position) =>
        position === index ? exercise : current,
      ),
    });
  }

  function removeExercise(index) {
    updateDraft({ exercises: draft.exercises.filter((_, position) => position !== index) });
  }

  function moveExercise(fromIndex, toIndex) {
    updateDraft({ exercises: moveItem(draft.exercises, fromIndex, toIndex) });
  }

  async function saveWorkout() {
    if (isSaving) return;
    setIsSaving(true);
    setSaveError('');
    setStatusMessage('');
    try {
      const savedWorkout = await api(
        draft.id ? `workouts/${draft.id}/` : 'workouts/',
        draft.id ? 'PUT' : 'POST',
        workoutPayload(draft),
      );
      setDraft(savedWorkout);
      setHasUnsavedChanges(false);
      setStatusMessage('Workout saved.');
      await refreshTrainingData();
    } catch (error) {
      setSaveError(error.message);
    } finally {
      setIsSaving(false);
    }
  }

  return {
    draft,
    hasUnsavedChanges,
    isSaving,
    saveError,
    statusMessage,
    setStatusMessage,
    updateDraft,
    openWorkout,
    addExercise,
    replaceExercise,
    removeExercise,
    moveExercise,
    saveWorkout,
  };
}
