// Run against a disposable database; this creates accounts, workouts, friendships, and blocks.
import assert from 'node:assert/strict';
const base = process.env.PROFILE_TEST_URL || 'http://localhost:3001';
let cookie = '';
const suffix = Date.now();
async function request(path, method = 'GET', data, expected = 200, authenticated = true) {
  const response = await fetch(base + path, {
    method,
    headers: { ...(authenticated && cookie ? { Cookie: cookie } : {}), ...(data === undefined ? {} : { 'Content-Type': 'application/json' }) },
    ...(data === undefined ? {} : { body: JSON.stringify(data) }),
  });
  const result = await response.json();
  assert.equal(response.status, expected, `${method} ${path}: ${JSON.stringify(result)}`);
  if (authenticated && response.headers.get('set-cookie')) cookie = response.headers.get('set-cookie').split(';')[0];
  return result;
}
async function register(label) {
  const account = { email: `${label}-${suffix}@example.com`, username: `${label}_${suffix}`, full_name: `${label} Test`, address: 'Hollows', password: 'password123' };
  await request('/api/auth/register', 'POST', account, 201);
  return { ...account, ...(await request('/api/profile')).user, cookie };
}
const owner = await register('bonus_owner');
const { exercises } = await request('/api/exercises');
const cardio = exercises.find(e => /cardio/i.test(e.equipment_type));
const strength = exercises.find(e => !/cardio/i.test(e.equipment_type));
assert.ok(cardio && strength, 'Test database must include strength and cardio exercises.');
async function workout(date, duration, list, template = false) {
  return request('/api/workouts', 'POST', { date, duration_minutes: duration, location: 'Private location', notes: 'Personal notes', feel: 7, effort: 8, is_template: template,
    exercises: list.map(e => ({ exercise_id: e.id, sets: 3, reps: 10, weight: /cardio/i.test(e.equipment_type) ? null : 25 })) }, 201);
}
await workout('2026-10-01', 30, [strength]);
await workout('2026-10-02', 45, [cardio]);
await workout('2026-10-03', 60, [strength, cardio]);
await workout('2026-10-04', null, [strength]);
await workout('2026-10-05', 100, [strength], true);
const ownHistory = (await request('/api/profile/workouts')).workouts;
assert.equal(ownHistory.length, 4);
assert.deepEqual(ownHistory.map(w => w.workout_type), ['strength', 'mixed', 'cardio', 'strength']);
assert.equal((await request('/api/profile/workouts?from=2026-10-02&to=2026-10-03')).workouts.length, 2);
assert.equal((await request('/api/profile/workouts?minMinutes=30&maxMinutes=30')).workouts.length, 1);
assert.equal((await request('/api/profile/workouts?minMinutes=0')).workouts.length, 3, 'Unknown duration excluded when a duration filter is active.');
assert.equal((await request('/api/profile/workouts?type=mixed')).workouts.length, 1);
assert.equal((await request('/api/profile/workouts?type=strength')).workouts.length, 2);
assert.equal((await request('/api/profile/workouts?from=2026-10-02&to=2026-10-03&minMinutes=45&maxMinutes=60&type=cardio')).workouts.length, 1);
assert.equal((await request('/api/profile/workouts?exercise=' + encodeURIComponent(strength.name))).workouts.length, 3);
assert.deepEqual((await request('/api/profile/workouts?exercise=not_an_exercise')).workouts, []);
for (const query of ['from=2026-02-30', 'to=invalid', 'from=2026-11-01&to=2026-01-01', 'minMinutes=5&maxMinutes=4', 'minMinutes=-1', 'minMinutes=1.5', 'maxMinutes=1441', 'type=unknown']) {
  await request('/api/profile/workouts?' + query, 'GET', undefined, 400);
}
let profile = await request(`/api/users/${owner.username}`, 'GET', undefined, 200, false);
assert.equal(profile.stats.total_workouts, 4);
assert.equal(profile.stats.total_minutes, 135);
assert.equal(profile.stats.friend_count, 0);
assert.equal(profile.workouts.length, 4);
for (const field of ['email', 'address', 'password_hash']) assert.equal(profile.user[field], undefined);
for (const w of profile.workouts) for (const field of ['notes', 'feel', 'effort', 'location', 'start_time', 'user_id']) assert.equal(w[field], undefined);
const filteredPublic = await request(`/api/users/${owner.username}?type=mixed`, 'GET', undefined, 200, false);
assert.equal(filteredPublic.workouts.length, 1);
assert.equal(filteredPublic.stats.total_workouts, 4, 'All-time totals remain independent of filters.');
await request('/api/users/missing_profile', 'GET', undefined, 404, false);
const visitor = await register('bonus_visitor');
assert.deepEqual((await request('/api/profile/workouts?type=strength')).workouts, [], 'Filters cannot retrieve another user’s private history.');
await request('/api/social/friends', 'POST', { friendId: owner.id });
cookie = owner.cookie;
await request('/api/social/friends', 'POST', { friendId: visitor.id });
profile = await request(`/api/users/${owner.username}`, 'GET', undefined, 200, false);
assert.equal(profile.stats.friend_count, 1, 'Reciprocal friendship rows count once.');
assert.equal((await request('/api/social/friends')).friends.filter(f => f.id === visitor.id).length, 1);
await request('/api/social/privacy', 'PATCH', { is_public: false });
const signedOutProfile = await request(`/api/users/${owner.username}`, 'GET', undefined, 200, false);
assert.equal(signedOutProfile.restricted, true);
assert.equal(signedOutProfile.friendship, 'signed-out');
assert.equal((await request(`/api/users/${owner.username}`)).friendship, 'self');
cookie = visitor.cookie;
assert.equal((await request(`/api/users/${owner.username}`)).friendship, 'friends');
const stranger = await register('bonus_stranger');
const restricted = await request(`/api/users/${owner.username}?type=strength`);
assert.deepEqual(restricted, {
  restricted: true,
  friendship: 'can-add',
  user: { id: owner.id, username: owner.username, full_name: owner.full_name, avatar: owner.avatar, is_public: 0 },
});
await request('/api/social/friends', 'POST', { friendId: restricted.user.id });
const added = await request(`/api/users/${owner.username}`);
assert.equal(added.friendship, 'friends');
assert.equal(added.restricted, false);
await request('/api/social/friends', 'DELETE', { friendId: restricted.user.id });
cookie = owner.cookie;
await request('/api/social/privacy', 'PATCH', { is_public: true });
await request('/api/social/block', 'POST', { userId: visitor.id });
cookie = visitor.cookie;
await request(`/api/users/${owner.username}`, 'GET', undefined, 404);
cookie = owner.cookie;
await request(`/api/users/${visitor.username}`, 'GET', undefined, 404);
assert.equal((await request(`/api/users/${owner.username}`)).stats.friend_count, 0);
for (const path of ['/history?type=mixed', `/users/${owner.username}`, '/social']) {
  const response = await fetch(base + path);
  const html = await response.text();
  assert.equal(response.status, 200, path);
  assert.ok(!html.includes('data-next-error-message'), path);
}
assert.ok(stranger.id);
console.log('Bonus profile checks passed: public summaries, privacy, blocks, distinct friend counts, combined filters, inclusive boundaries, validation, and account isolation.');
