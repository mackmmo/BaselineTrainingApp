import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../components/ui/tabs.jsx';
import React, { useEffect, useState } from 'react';
import { Button } from '../../components/ui/button.jsx';
import { ScrollArea } from '../../components/ui/scroll-area.jsx';
import { api } from '../../lib/api.js';
import { Popover, PopoverTrigger, PopoverContent } from '../../components/ui/popover.jsx';
import { AppAlert } from '../../components/app-ui.jsx';
function WorkoutList({ workouts, selectedWorkoutId, onSelectWorkout, isSharedList = false }) {
  return (
    <ScrollArea
      className="h-64"
      aria-label={isSharedList ? 'Shared workouts' : 'Saved workout list'}
    >
      {workouts.length ? (
        <ul className="workout-saved-rows">
          {workouts.map((workout) => (
            <li key={workout.id}>
              <Button
                type="button"
                variant="ghost"
                aria-pressed={selectedWorkoutId === workout.id}
                className="h-auto w-full justify-start whitespace-normal rounded-none px-3 py-3 text-left data-[selected=true]:bg-accent"
                data-selected={selectedWorkoutId === workout.id}
                onClick={() => onSelectWorkout(workout, isSharedList)}
              >
                <span className="min-w-0 break-words">
                  <strong className="block text-sm font-medium">{workout.name}</strong>
                  <small className="block text-xs text-muted-foreground">
                    @{workout.creator} · {workout.exercises.length}{' '}
                    {workout.exercises.length === 1 ? 'exercise' : 'exercises'} · {workout.minutes}{' '}
                    min{!isSharedList && workout.is_shared ? ' · Shared' : ''}
                  </small>
                </span>
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="workout-empty">
          {isSharedList ? 'No workouts shared by others yet.' : 'No saved workouts.'}
        </p>
      )}
    </ScrollArea>
  );
}

function SharedWorkouts({ onSelectWorkout }) {
  const [sharedWorkouts, setSharedWorkouts] = useState(null),
    [error, setError] = useState('');
  useEffect(() => {
    let isMounted = true;
    api('workouts/shared/')
      .then((workoutsFromServer) => {
        if (isMounted) setSharedWorkouts(workoutsFromServer);
      })
      .catch((error) => {
        if (isMounted) setError(error.message);
      });
    return () => {
      isMounted = false;
    };
  }, []);
  if (error) return <AppAlert>{error}</AppAlert>;
  return sharedWorkouts ? (
    <WorkoutList workouts={sharedWorkouts} isSharedList onSelectWorkout={onSelectWorkout} />
  ) : (
    <p className="workout-empty">Loading…</p>
  );
}

export function SavedWorkoutPicker({ workouts, selectedWorkoutId, isSaving, onOpenWorkout }) {
  const [pickerOpen, setPickerOpen] = useState(false);
  function selectWorkout(workout, copyShared) {
    setPickerOpen(false);
    onOpenWorkout(workout, copyShared);
  }
  return (
    <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" size="sm" disabled={isSaving}>
          Saved workouts
        </Button>
      </PopoverTrigger>
      <PopoverContent
        side="bottom"
        align="end"
        className="workout-picker w-80 max-w-[calc(100vw-2rem)] p-0"
        aria-label="Saved workouts"
      >
        <Tabs defaultValue="mine">
          <TabsList className="m-2">
            <TabsTrigger value="mine">Mine</TabsTrigger>
            <TabsTrigger value="shared">Shared</TabsTrigger>
          </TabsList>
          <TabsContent value="mine">
            <WorkoutList
              workouts={workouts}
              selectedWorkoutId={selectedWorkoutId}
              onSelectWorkout={selectWorkout}
            />
          </TabsContent>
          <TabsContent value="shared">
            <SharedWorkouts onSelectWorkout={selectWorkout} />
          </TabsContent>
        </Tabs>
      </PopoverContent>
    </Popover>
  );
}
