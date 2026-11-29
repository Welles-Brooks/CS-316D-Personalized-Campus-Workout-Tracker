# Wilson Fitness

## Setup

1. Install dependencies with `npm install`.
2. Create `.env.local` with `SESSION_SECRET=` followed by a random secret at least 32 characters long.
3. Run `npm run db:init` to create the database tables.
4. Run `npm run db:seed` to load sample records. **This deletes existing records.**
5. Run `npm run dev`, then visit http://localhost:3000/login.

Seed accounts: `carlie@gmail.com`, `pk@gmail.com`, `sola@gmail.com`.
All three use password `password123`.

## User profile

- `/register`: create an account and sign in automatically.
- `/login`: sign in with email and password.
- `/profile`: read-only overview with avatar, residence, fitness goals/preferences, recent workouts, and saved workouts.
- `/profile/edit`: edit account details, required residence, fitness preferences, and preset avatar; Save returns to the overview and Cancel discards edits.
- `/profile/security`: change your password. The account menu also provides logout.
- `/history`: view and filter completed workouts, newest first, with exercise and equipment summaries.
- `/users/[username]`: view a shared profile linked from Social, subject to privacy and block rules.

Pages call explicit JSON API endpoints with `fetch`. The session cookie identifies the current user; client-supplied IDs never choose whose profile is accessed or changed. Password hashes are never returned. Shared profiles and history filters are described below.

### API

| Method | Endpoint | Input / response |
| --- | --- | --- |
| POST | `/api/auth/register` | `{email, username, full_name, address, password, avatar?}` → `{success: true}` (201) |
| POST | `/api/auth/login` | `{email, password}` → `{success: true}` |
| POST | `/api/auth/logout` | `{}` → `{success: true}` |
| GET | `/api/profile` | `{user: {id, email, username, full_name, address, avatar, fitness_goals, experience_level, preferred_workout_minutes, workouts_per_week, is_public}}` |
| PATCH | `/api/profile` | Complete editable profile form → `{user: ...}` |
| PATCH | `/api/profile/password` | `{current_password, new_password}` → `{success: true}` |
| GET | `/api/profile/workouts` | `{workouts: [...]}` including exercises, sets, reps, weight, and equipment |
| GET | `/api/profile/saved-workouts` | `{workouts: [...]}` including owned saves and saves from public accounts |

Profile and workout endpoints require authentication (401 otherwise). Invalid fields return 400; duplicate email/username returns 409. Errors have shape `{error: "message"}`. Responses use `Cache-Control: no-store`.

Example profile update JSON:

```json
{
  "email": "carlie@gmail.com",
  "username": "carlielifts",
  "full_name": "Carlie Scheer",
  "address": "Hollows",
  "avatar": "avery",
  "fitness_goals": "Build strength",
  "experience_level": "Intermediate",
  "preferred_workout_minutes": 60,
  "workouts_per_week": 4
}
```

The ID cannot be edited. `address` now stores a required residence selected from the shared Duke housing list or `Off-campus`; arbitrary addresses are rejected. `avatar` is a preset identifier (`avery`, `jordan`, `riley`, `kai`, `sage`, or `alex`). Photo uploads are not supported. Run `npm run db:init` when updating an existing checkout to add the avatar column without deleting records.

Residence choices come from Duke’s [East Campus houses](https://students.duke.edu/living/housing/first-year-housing/east-campus-houses/) and [upperclass housing](https://students.duke.edu/living/housing/upperclass-housing/quad-descriptions/) pages. The API and forms use the same list in `lib/profile-options.ts`.

 Fitness preferences can be blank (`null` for numeric values). Experience level accepts Beginner, Intermediate, or Advanced. Passwords require at least 8 characters and at most 72 UTF-8 bytes, matching bcrypt's input limit.

### Milestone demonstration

1. Log in as Carlie and open `/profile`. Your personal account was updated to Hollows; sample seed residences are defined in `scripts/seed.js`.
2. In browser developer tools, open Network and inspect `GET /api/profile`: this queries SQLite and returns the signed-in user's profile as JSON.
3. Click Edit profile, change your goals or avatar, and save. Inspect `PATCH /api/profile`, then reload to verify persistence.
4. Open History and inspect `GET /api/profile/workouts`. Carlie has three completed sample workouts; the planned template is excluded.
5. Log out and log in as Priscilla (`pk@gmail.com`) to see a different history and a saved workout.
6. Log out and request `/api/profile` to demonstrate the 401 response.

Workout creation, saving/removing workouts, and social interactions belong to the corresponding teammates. This profile implementation reads their shared tables. The seed stores cardio minutes in `reps`; the UI labels recognized cardio records accordingly. Weight is displayed in pounds, matching the seed convention.

## Verification

Run `npm run lint`, `npx tsc --noEmit`, and `npm run build`.

The integration script creates test accounts and changes test data. **Use a disposable database populated by `scripts/seed.js`, never your working database.** It expects the sample accounts above.

For example, create a temporary directory, copy a freshly seeded `data/app.db` into it, and start the test server in one terminal:

```sh
FITNESS_DB_PATH=/absolute/path/to/disposable/app.db npm run dev -- --port 3001
```

In a second terminal:

```sh
node scripts/test-profile.mjs
```

Checks cover anonymous access, registration, duplicate accounts, profile validation and persistence, immutable IDs, required residence, off-campus selection, avatar persistence, password changes, logout, account isolation, history ordering, saved workouts, and page HTTP responses. This is an API integration check; it does not automate browser interaction.

## Database workflow

`db/schema.sql` defines the tables; `data/app.db` holds local records and is ignored by Git. `db:init` creates missing tables but does not migrate existing ones. For disposable development data, recreate the database and reseed after schema changes. Preserve important records before doing so.

## LLM Use

LLMs were used to assist with the implementation of the code. We verified the implementation as we went through local rendering and testing the features.

## Public profiles and history filters

Social feed author names/avatars, friend names, and search-result names link to `/users/[username]`. The shared profile shows completed-workout count, total recorded workout minutes, distinct friend count, fitness preferences, and workout summaries. All-time totals exclude templates and are independent of history filters; missing workout durations contribute no minutes. Reciprocal friendship rows count once.

`GET /api/users/[username]` returns `{user, stats, workouts}`. It excludes email, residence, password hashes, personal notes/ratings, start times, and workout locations. Public accounts are accessible without login. Private accounts follow Social's existing friends-only policy: only the owner and friends may view them. Blocks in either direction deny access. Missing or inaccessible profiles return the same 404 response. Use the existing privacy switch on Social to change visibility.

`/history` and shared profiles offer inclusive start/end dates, min/max duration, workout type, and exercise-name search. Filters combine with AND, and results remain newest first. Personal history filter values are kept in the URL so links can be bookmarked and browser Back/Forward restores the view.

Both `GET /api/profile/workouts` and `GET /api/users/[username]` accept:

| Query parameter | Meaning |
| --- | --- |
| `from`, `to` | Inclusive date boundaries (`YYYY-MM-DD`) |
| `minMinutes`, `maxMinutes` | Inclusive whole-minute duration bounds, 0–1440 |
| `type` | `strength`, `cardio`, `mixed`, or `unclassified` |
| `exercise` | Case-insensitive exercise-name substring (up to 120 characters) |

Workout type is derived from recorded exercises: equipment types containing “cardio” are cardio; other exercise equipment types are strength. Workouts with both are mixed, and workouts without exercises are unclassified. No schema migration is needed. Workouts with unknown duration are excluded when a duration limit is active. Invalid dates, reversed ranges, and invalid types return 400.

Example: `/api/profile/workouts?from=2026-10-01&to=2026-10-31&minMinutes=30&type=strength`.

Against the same disposable, seeded test server described above, run `node scripts/test-profile-bonus.mjs`. It creates isolated test accounts and verifies public-field redaction, totals, friends-only visibility, bilateral blocks, distinct friend counts, combined filters, date/duration boundaries, invalid inputs, and account isolation. Do not run it against your working database.

### Updating after pulling database changes

After pulling changes that add tables (including Social's `workout_attendees`), run `npm run db:init` before opening the updated features. It creates missing tables without deleting your accounts or workouts. Do not run `db:seed` to update a database whose records you want to keep.

`node scripts/test-client-api.mjs` checks empty and non-JSON API error handling. `scripts/test-social-feed.mjs` is a separate regression check for a disposable pre-Social database: point the isolated server's `FITNESS_DB_PATH` and the test's `FITNESS_SOCIAL_TEST_DB` to that same fixture. It confirms missing-table errors return JSON and initializing the schema preserves records and restores Social reads.
