import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { AppAlert, AppButton } from '../components/app-ui.jsx';
import { api } from '../lib/api.js';

export const TrainingContext = createContext(null);

export function useTrainingData() {
  const training = useContext(TrainingContext);
  if (!training) throw new Error('useTrainingData requires a TrainingProvider');
  return training;
}

// The provider is mounted once per signed-in account. Navigation keeps these records alive.
export function TrainingProvider({ username, signOut, children }) {
  const [workouts, setWorkouts] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [cycles, setCycles] = useState([]);
  const [assessments, setAssessments] = useState([]);
  const [goals, setGoals] = useState([]);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [pendingActions, setPendingActions] = useState(0);
  const [trainingError, setTrainingError] = useState('');
  const latestRefresh = useRef(0);
  const isBusy = pendingActions > 0;

  async function refreshTrainingData() {
    const requestId = ++latestRefresh.current;
    const [savedWorkouts, trainingSessions, trainingCycles, fingerAssessments, trainingGoals] =
      await Promise.all([
        api('workouts/'),
        api('sessions/'),
        api('cycles/'),
        api('assessments/'),
        api('goals/'),
      ]);

    // A slower refresh must not replace a newer snapshot.
    if (requestId !== latestRefresh.current) return;
    setWorkouts(savedWorkouts);
    setSessions(trainingSessions);
    setCycles(trainingCycles);
    setAssessments(fingerAssessments);
    setGoals(trainingGoals);
    setHasLoaded(true);
  }

  // The session flow checks this result before opening the rating dialog.
  async function runTrainingAction(action) {
    setPendingActions((count) => count + 1);
    setTrainingError('');
    try {
      await action();
      return true;
    } catch (error) {
      setTrainingError(error.message);
      return false;
    } finally {
      setPendingActions((count) => count - 1);
    }
  }

  useEffect(() => {
    void runTrainingAction(refreshTrainingData);
  }, []);

  const signOutAccount = () => runTrainingAction(signOut);
  if (!hasLoaded)
    return (
      <main className="loading">
        {trainingError ? (
          <>
            <AppAlert>{trainingError}</AppAlert>
            <AppButton disabled={isBusy} onClick={() => runTrainingAction(refreshTrainingData)}>
              Retry
            </AppButton>
            <AppButton disabled={isBusy} onClick={signOutAccount}>
              Sign out
            </AppButton>
          </>
        ) : (
          'Loading…'
        )}
      </main>
    );

  const training = {
    username,
    workouts,
    cycles,
    sessions,
    setSessions,
    assessments,
    setAssessments,
    goals,
    setGoals,
    refreshTrainingData,
    runTrainingAction,
    isBusy,
    trainingError,
    clearTrainingError: () => setTrainingError(''),
    signOut: signOutAccount,
  };
  return <TrainingContext.Provider value={training}>{children}</TrainingContext.Provider>;
}
