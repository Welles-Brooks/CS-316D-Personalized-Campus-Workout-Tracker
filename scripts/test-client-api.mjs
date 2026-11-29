import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
// Load this dependency-free browser module without changing the project's module configuration.
const source = await readFile(new URL('../lib/client-api.js', import.meta.url), 'utf8');
const { api } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
const originalFetch = globalThis.fetch;
try {
  for (const body of ['', '<html>Server error</html>']) {
    globalThis.fetch = async () => new Response(body, { status: 500 });
    await assert.rejects(api('/api/social/feed'), { message: '/api/social/feed failed (HTTP 500). Please try again.' });
  }
  globalThis.fetch = async () => Response.json({ error: 'Please log in to continue.' }, { status: 401 });
  await assert.rejects(api('/api/social/feed'), { message: 'Please log in to continue.' });
  globalThis.fetch = async () => new Response('', { status: 200 });
  await assert.rejects(api('/api/social/feed'), { message: '/api/social/feed returned an invalid response. Please try again.' });
  globalThis.fetch = async () => Response.json({ feed: [] });
  assert.deepEqual(await api('/api/social/feed'), { feed: [] });
  globalThis.fetch = async () => new Response(null, { status: 204 });
  assert.equal(await api('/api/social/feed'), null);
  console.log('API client checks passed: empty/HTML errors, JSON errors, invalid success responses, valid JSON, and 204 responses.');
} finally { globalThis.fetch = originalFetch; }
