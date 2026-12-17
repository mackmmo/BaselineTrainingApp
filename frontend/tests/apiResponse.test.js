import test from 'node:test';
import assert from 'node:assert/strict';
import { readApiResponse } from '../src/lib/apiResponse.js';
test('HTML and empty API errors produce readable messages', async () => {
  await assert.rejects(
    readApiResponse(new Response('<!DOCTYPE html><html>Forbidden</html>', { status: 403 })),
    /security check/,
  );
  await assert.rejects(
    readApiResponse(new Response('<!DOCTYPE html><html>Proxy error</html>', { status: 502 })),
    /HTTP 502/,
  );
  await assert.rejects(readApiResponse(new Response('', { status: 500 })), /HTTP 500/);
  assert.equal(await readApiResponse(new Response(null, { status: 204 })), null);
  assert.deepEqual(await readApiResponse(new Response('{"user":"test"}')), { user: 'test' });
  await assert.rejects(
    readApiResponse(new Response('{"detail":"Incorrect username or password."}', { status: 400 })),
    /Incorrect username/,
  );
});
