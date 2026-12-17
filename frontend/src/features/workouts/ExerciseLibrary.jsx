import React from 'react';
import { Plus } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger } from '../../components/ui/tabs.jsx';
import { AppLabel, AppSelect } from '../../components/app-ui.jsx';
import { Button } from '../../components/ui/button.jsx';
import { Card } from '../../components/ui/card.jsx';
import { ScrollArea } from '../../components/ui/scroll-area.jsx';

export function ExerciseLibrary({
  library,
  isSaving,
  onCreateExercise,
  onInspectExercise,
  onAddExercise,
}) {
  const {
    visibleExercises,
    source,
    selectSource,
    presetCategories,
    selectedCategory,
    setSelectedCategory,
    emptyMessage,
  } = library;
  return (
    <Card className="workout-library-pane gap-0 rounded-lg p-0 shadow-none">
      <div className="workout-pane-heading">
        <h2>Exercise Library</h2>
        <span className="text-xs text-muted-foreground">{visibleExercises.length}</span>
      </div>
      <div className="px-3 pt-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={isSaving}
          onClick={onCreateExercise}
        >
          <Plus className="size-3.5" />
          Custom exercise
        </Button>
      </div>
      <Tabs className="mx-3 mb-2" value={source} onValueChange={selectSource}>
        <TabsList className="w-full">
          {['Presets', 'Mine', 'Shared'].map((label) => (
            <TabsTrigger key={label} value={label}>
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      {source === 'Presets' && (
        <div className="workout-filter">
          <AppLabel>
            Category
            <AppSelect
              value={selectedCategory}
              onChange={(event) => setSelectedCategory(event.target.value)}
            >
              {presetCategories.map((category) => (
                <option key={category}>{category}</option>
              ))}
            </AppSelect>
          </AppLabel>
        </div>
      )}
      {emptyMessage && <p className="workout-empty">{emptyMessage}</p>}
      <ScrollArea className="workout-library-scroll" aria-label="Exercise library">
        <ul className="workout-library-rows">
          {visibleExercises.map((exercise) => (
            <li key={exercise.key}>
              <Button
                type="button"
                variant="ghost"
                className="workout-library-name h-auto min-w-0 flex-1 justify-start whitespace-normal rounded-none px-3 py-2 text-left"
                onClick={() => onInspectExercise(exercise, source)}
                aria-label={`Inspect ${exercise.name} · ${exercise.variant}`}
              >
                <span>
                  <strong>{exercise.name}</strong>
                  <small>{exercise.variant}</small>
                </span>
              </Button>
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                disabled={isSaving}
                aria-label={`Add ${exercise.name} · ${exercise.variant}`}
                onClick={() => onAddExercise(exercise)}
              >
                <Plus className="size-4" />
              </Button>
            </li>
          ))}
        </ul>
      </ScrollArea>
    </Card>
  );
}
