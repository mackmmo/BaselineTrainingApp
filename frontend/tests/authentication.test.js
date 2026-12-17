import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

test('startup checks Django login before loading records and shows login errors', async (t) => {
  const vite = await createServer({
    server: { middlewareMode: true, ws: false, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });
  t.after(() => vite.close());
  const { default: App } = await vite.ssrLoadModule('/src/app/App.jsx');
  const { Login } = await vite.ssrLoadModule('/src/features/auth/Login.jsx');
  const { TrainingApp } = await vite.ssrLoadModule('/src/app/TrainingApp.jsx');
  const { TrainingContext, TrainingProvider } = await vite.ssrLoadModule(
    '/src/providers/TrainingProvider.jsx',
  );

  assert.match(renderToStaticMarkup(createElement(App)), /Loading/);
  const login = renderToStaticMarkup(
    createElement(Login, { auth: { authError: 'Wrong password', isSubmitting: true } }),
  );
  assert.match(login, /Wrong password/);
  assert.match(login, /current-password/);
  assert.match(login, /Please wait/);

  const app = createElement(TrainingApp);
  assert.throws(() => renderToStaticMarkup(app), /requires a TrainingProvider/);
  assert.match(
    renderToStaticMarkup(createElement(TrainingProvider, { username: 'climber' }, app)),
    /Loading/,
  );
  const records = { sessions: [], goals: [], assessments: [], workouts: [], cycles: [] };
  const home = renderToStaticMarkup(
    createElement(TrainingContext.Provider, { value: { ...records, username: 'climber' } }, app),
  );
  assert.match(home, /Welcome back, climber/);
  assert.match(home, /No upcoming sessions/);
});
