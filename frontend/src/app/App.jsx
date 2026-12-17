import { AppAlert, AppButton } from '../components/app-ui.jsx';
import React from 'react';
import { useAuth } from '../features/auth/useAuth.js';
import { Login } from '../features/auth/Login.jsx';
import { TrainingProvider } from '../providers/TrainingProvider.jsx';
import { TrainingApp } from './TrainingApp.jsx';

export default function App() {
  const auth = useAuth();
  if (auth.isCheckingLogin) return <main className="loading">Loading…</main>;
  if (auth.username === undefined)
    return (
      <main className="loading">
        <AppAlert>{auth.authError}</AppAlert>
        <AppButton onClick={auth.checkLogin}>Retry</AppButton>
      </main>
    );
  if (!auth.username) return <Login auth={auth} />;

  // Remounting on account changes discards the previous user's records and drafts.
  return (
    <TrainingProvider key={auth.username} username={auth.username} signOut={auth.signOut}>
      <TrainingApp />
    </TrainingProvider>
  );
}
