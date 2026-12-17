import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

test('the records table renders the selected board and its grade', async (t) => {
  // Load JSX through the same aliases and transforms as the app, without opening a port.
  const vite = await createServer({
    server: { middlewareMode: true, ws: false, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });
  t.after(() => vite.close());
  const { ClimbingRecords } = await vite.ssrLoadModule(
    '/src/features/dashboard/ClimbingRecords.jsx',
  );
  const html = renderToStaticMarkup(
    createElement(ClimbingRecords, {
      activities: ['board:kilter'],
      fields: ['send'],
      sessions: [
        {
          id: 1,
          date: '2026-12-11',
          kind: 'climbing',
          status: 'completed',
          climbing_type: 'bouldering',
          board_type: 'kilter',
          climbs: [{ grade_system: 'v', grade: 'V5', outcome: 'flash' }],
        },
      ],
    }),
  );
  assert.match(html, /Kilter Board/);
  assert.match(html, />V5<\/button>/);
  assert.doesNotMatch(html, /MoonBoard|>Flash</);
});
