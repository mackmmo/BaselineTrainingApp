import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { AppAlert } from '../../components/app-ui.jsx';
import { useTrainingData } from '../../providers/TrainingProvider.jsx';
import { useWorkoutDraft } from './useWorkoutDraft.js';
import { useExerciseLibrary } from './useExerciseLibrary.js';
import { WorkoutEditor } from './WorkoutEditor.jsx';
import { ExerciseLibrary } from './ExerciseLibrary.jsx';
import { SavedWorkoutPicker } from './SavedWorkoutPicker.jsx';
import { Button } from '../../components/ui/button.jsx';
import { WorkoutDetails } from './WorkoutDetails.jsx';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog.jsx';

export function WorkoutBuilder() {
  const { workouts, refreshTrainingData } = useTrainingData();
  const workout = useWorkoutDraft(refreshTrainingData);
  // Both layouts use the same filters and request state, even when the mobile dialog closes.
  const library = useExerciseLibrary();
  const [isLibraryOpen, setLibraryOpen] = useState(false);
  const [addedCount, setAddedCount] = useState(0);
  const [exerciseDialog, setExerciseDialog] = useState(null);

  function addExercise(exercise) {
    workout.addExercise(exercise);
    if (isLibraryOpen) setAddedCount((count) => count + 1);
  }

  function createCustomExercise() {
    setLibraryOpen(false);
    setExerciseDialog({ exercise: { name: '', target: '' }, mode: 'create' });
  }

  function inspectExercise(exercise, source) {
    const modeBySource = { Presets: 'preview', Mine: 'editLibrary', Shared: 'copy' };
    setExerciseDialog({ exercise, mode: modeBySource[source] });
  }

  function saveLibraryExercise(exercise, isShared) {
    const ownedExerciseId =
      exerciseDialog.mode === 'editLibrary' ? exerciseDialog.exercise.record.id : null;
    return library.saveLibraryExercise(exercise, isShared, ownedExerciseId);
  }

  function finishExerciseEdit(exercise, action) {
    if (action === 'add') addExercise(exercise);
    else if (action === 'library') workout.setStatusMessage('Exercise saved.');
    else if (action === 'apply') workout.replaceExercise(exerciseDialog.index, exercise);
    setExerciseDialog(null);
  }

  const libraryPanel = (
    <ExerciseLibrary
      library={library}
      isSaving={workout.isSaving}
      onCreateExercise={createCustomExercise}
      onInspectExercise={inspectExercise}
      onAddExercise={addExercise}
    />
  );
  return (
    <section className="workout-workspace" aria-label="Workout management">
      <div className="page-heading workout-page-heading">
        <h1>Workouts</h1>
        <div
          role="group"
          aria-label="Workout actions"
          className="flex flex-wrap items-center gap-2"
        >
          <Button
            type="button"
            size="sm"
            disabled={workout.isSaving}
            onClick={() => workout.openWorkout()}
          >
            <Plus className="size-3.5" />
            New workout
          </Button>

          <SavedWorkoutPicker
            workouts={workouts}
            selectedWorkoutId={workout.draft.id}
            isSaving={workout.isSaving}
            onOpenWorkout={workout.openWorkout}
          />
        </div>
      </div>
      {workout.saveError && <AppAlert>{workout.saveError}</AppAlert>}
      <div className="workout-columns">
        <WorkoutEditor
          workout={workout}
          onOpenLibrary={() => {
            setAddedCount(0);
            setLibraryOpen(true);
          }}
          onEditExercise={(exercise, index) =>
            setExerciseDialog({ exercise, index, mode: 'editDraft' })
          }
        />
        <div className="desktop-exercise-library">{libraryPanel}</div>
      </div>
      <Dialog open={isLibraryOpen} onOpenChange={setLibraryOpen}>
        <DialogContent
          className="exercise-library-dialog flex flex-col gap-0 p-0"
          aria-describedby={undefined}
        >
          <DialogHeader className="sr-only">
            <DialogTitle>Exercise Library</DialogTitle>
          </DialogHeader>
          {libraryPanel}
          <div className="flex shrink-0 items-center justify-between border-t p-3">
            <span role="status" className="text-xs text-muted-foreground">
              {addedCount ? `${addedCount} added · ` : ''}
              {workout.draft.exercises.length} in workout
            </span>
            <Button type="button" size="sm" onClick={() => setLibraryOpen(false)}>
              Done
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {exerciseDialog && (
        <WorkoutDetails
          exercise={exerciseDialog.exercise}
          editing={exerciseDialog.mode !== 'preview'}
          creating={exerciseDialog.mode === 'create'}
          owned={exerciseDialog.mode === 'editLibrary'}
          copy={exerciseDialog.mode === 'copy'}
          onLibrarySave={saveLibraryExercise}
          onClose={() => setExerciseDialog(null)}
          onSave={finishExerciseEdit}
        />
      )}
    </section>
  );
}
