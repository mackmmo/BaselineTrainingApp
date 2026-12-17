import React from 'react';
import { Plus, X, ChevronUp, ChevronDown } from 'lucide-react';
import { AppLabel, AppInput, AppSelect } from '../../components/app-ui.jsx';
import { prescriptionSummary } from './prescription.js';
import { Switch } from '../../components/ui/switch.jsx';
import { Button } from '../../components/ui/button.jsx';
import { Card } from '../../components/ui/card.jsx';
import { Badge } from '../../components/ui/badge.jsx';
import { ScrollArea } from '../../components/ui/scroll-area.jsx';

export function WorkoutEditor({ workout, onOpenLibrary, onEditExercise }) {
  const {
    draft,
    isSaving,
    hasUnsavedChanges,
    statusMessage,
    updateDraft,
    saveWorkout,
    moveExercise,
    removeExercise,
  } = workout;
  return (
    <Card
      as="form"
      className="workout-editor-pane gap-0 rounded-lg p-0 shadow-none"
      onSubmit={(event) => {
        event.preventDefault();
        saveWorkout();
      }}
    >
      <div className="workout-pane-heading">
        <h2>
          {draft.id
            ? 'Edit workout'
            : draft.copiedFrom
              ? `Copy from @${draft.copiedFrom}`
              : 'New workout'}
        </h2>
        <Badge variant="secondary">
          {hasUnsavedChanges ? 'Unsaved' : draft.id ? 'Saved' : 'Draft'}
        </Badge>
      </div>
      <div className="workout-editor-fields">
        <AppLabel>
          Workout name
          <AppInput
            required
            maxLength={120}
            disabled={isSaving}
            value={draft.name}
            placeholder="Workout name"
            onChange={(event) => updateDraft({ name: event.target.value })}
          />
        </AppLabel>
        <div className="form-row">
          <AppLabel>
            Focus
            <AppSelect
              value={draft.category}
              disabled={isSaving}
              onChange={(event) => updateDraft({ category: event.target.value })}
            >
              {['Strength', 'Endurance', 'Technique', 'Recovery'].map((category) => (
                <option key={category}>{category}</option>
              ))}
            </AppSelect>
          </AppLabel>
          <AppLabel>
            Minutes
            <AppInput
              type="number"
              required
              min="1"
              max="1440"
              disabled={isSaving}
              value={draft.minutes}
              onChange={(event) => updateDraft({ minutes: event.target.value })}
            />
          </AppLabel>
        </div>
      </div>
      <div className="workout-exercise-heading">
        <h3>
          Exercises <span className="text-muted-foreground">({draft.exercises.length})</span>
        </h3>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mobile-library-trigger hidden max-[700px]:inline-flex"
          onClick={onOpenLibrary}
        >
          <Plus className="size-4" />
          Exercise Library
        </Button>
      </div>
      <ScrollArea className="workout-editor-scroll" aria-label="Workout exercises">
        {!draft.exercises.length ? (
          <p className="workout-empty">Add exercises from the library.</p>
        ) : (
          <ol className="workout-editor-rows">
            {draft.exercises.map((exercise, index) => (
              <li key={index}>
                <span
                  className="w-6 shrink-0 text-center text-xs tabular-nums text-muted-foreground"
                  aria-hidden="true"
                >
                  {index + 1}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  className="workout-editor-name h-auto min-w-0 flex-1 justify-start whitespace-normal rounded-none px-1 py-2 text-left"
                  disabled={isSaving}
                  onClick={() => onEditExercise(exercise, index)}
                  aria-label={`Edit ${exercise.name}, exercise ${index + 1}`}
                >
                  <span>
                    <strong>{exercise.name}</strong>
                    <small>{prescriptionSummary(exercise)}</small>
                  </span>
                </Button>
                <div
                  className="flex shrink-0 items-center"
                  role="group"
                  aria-label={`Reorder ${exercise.name}, exercise ${index + 1}`}
                >
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={isSaving || index === 0}
                    title="Move up"
                    aria-label={`Move ${exercise.name} up, exercise ${index + 1}`}
                    onClick={() => moveExercise(index, index - 1)}
                  >
                    <ChevronUp className="size-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={isSaving || index === draft.exercises.length - 1}
                    title="Move down"
                    aria-label={`Move ${exercise.name} down, exercise ${index + 1}`}
                    onClick={() => moveExercise(index, index + 1)}
                  >
                    <ChevronDown className="size-4" />
                  </Button>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={isSaving}
                  aria-label={`Remove ${exercise.name}, exercise ${index + 1}`}
                  onClick={() => removeExercise(index)}
                >
                  <X className="size-4" />
                </Button>
              </li>
            ))}
          </ol>
        )}
      </ScrollArea>
      <div className="workout-editor-footer">
        <label className="flex items-center gap-2 text-xs">
          <Switch
            checked={!!draft.is_shared}
            disabled={isSaving}
            onCheckedChange={(checked) => updateDraft({ is_shared: checked === true })}
          />
          Share with all users
        </label>
        {statusMessage && (
          <span role="status" className="text-xs text-muted-foreground">
            {statusMessage}
          </span>
        )}
        <div className="ml-auto flex items-center gap-2">
          <Button
            type="submit"
            size="sm"
            disabled={isSaving || !draft.name.trim() || !draft.exercises.length}
          >
            {isSaving ? 'Saving…' : draft.copiedFrom ? 'Save copy' : 'Save workout'}
          </Button>
        </div>
      </div>
    </Card>
  );
}
