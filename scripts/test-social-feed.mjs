// Use only a disposable, seeded pre-Social database (without workout_attendees).
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile, realpath } from 'node:fs/promises';
const require = createRequire(import.meta.url);
const Database = require('better-sqlite3');
const base = process.env.PROFILE_TEST_URL || 'http://localhost:3001';
const filename = process.env.FITNESS_SOCIAL_TEST_DB;
assert.ok(filename, 'Set FITNESS_SOCIAL_TEST_DB to the isolated server database.');
assert.notEqual(await realpath(filename), await realpath(new URL('../data/app.db', import.meta.url)), 'Never run this test against the working database.');
const db = new Database(filename);
assert.equal(db.prepare("SELECT 1 FROM sqlite_master WHERE name = 'workout_attendees'").get(), undefined, 'Use a fixture without the new table.');
const counts = () => ['users', 'workouts', 'comments'].map(table => db.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get().count);
const before = counts();
const login = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'carlie@gmail.com', password: 'password123' }) });
assert.equal(login.status, 200);
const headers = { Cookie: login.headers.get('set-cookie').split(';')[0] };
let response = await fetch(base + '/api/social/feed', { headers });
assert.equal(response.status, 500);
assert.match(response.headers.get('content-type'), /application\/json/);
assert.equal(typeof (await response.json()).error, 'string');
// This is the same non-destructive schema initialization as npm run db:init.
db.exec(await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8'));
assert.deepEqual(counts(), before);
for (const endpoint of ['feed', 'friends', 'privacy', 'block']) {
  response = await fetch(base + '/api/social/' + endpoint, { headers });
  assert.equal(response.status, 200, endpoint);
  const result = await response.json();
  if (endpoint === 'feed') assert.ok(result.feed.length > 0);
}
response = await fetch(base + '/api/social/feed');
assert.equal(response.status, 401);
assert.equal(typeof (await response.json()).error, 'string');
db.close();
console.log('Social regression passed: schema failure returns JSON, schema initialization preserves records, all four Social reads succeed, and signed-out access returns JSON 401.');
