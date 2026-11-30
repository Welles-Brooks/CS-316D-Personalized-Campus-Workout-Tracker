import { unstable_rethrow } from 'next/navigation';
import { residences, avatars, defaultAvatar } from '@/lib/profile-options';
import db from '@/lib/db';
import { getCurrentUser } from '@/lib/session';

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}
export async function handle(work: () => Promise<Response>) {
  try { return await work(); }
  catch (error) {
    unstable_rethrow(error);
    if (error instanceof ApiError) return json({ error: error.message }, error.status);
    if ((error as { code?: string }).code === 'SQLITE_CONSTRAINT_UNIQUE') return json({ error: 'Email or username already in use.' }, 409);
    console.error('Profile API failed:', error);
    return json({ error: 'Something went wrong. Please try again.' }, 500);
  }
}
export async function body(request: Request): Promise<Record<string, unknown>> {
  if (request.headers.get('origin') && request.headers.get('origin') !== new URL(request.url).origin) throw new ApiError(403, 'Invalid request origin.');
  try {
    const value = await request.json();
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error();
    return value;
  } catch { throw new ApiError(400, 'Send a valid JSON object.'); }
}
export function text(value: unknown, name: string, max: number, required = true) {
  if (typeof value !== 'string' || value.trim().length > max || (required && !value.trim())) throw new ApiError(400, `${name} is required and must be at most ${max} characters.`);
  return value.trim();
}
export function password(value: unknown) {
  if (typeof value !== 'string' || value.length < 8 || Buffer.byteLength(value, 'utf8') > 72) throw new ApiError(400, 'Password must be at least 8 characters and at most 72 UTF-8 bytes.');
  return value;
}
export function account(input: Record<string, unknown>) {
  const email = text(input.email, 'Email', 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ApiError(400, 'Enter a valid email address.');
  const username = text(input.username, 'Username', 30);
  if (!/^[a-zA-Z0-9_]+$/.test(username)) throw new ApiError(400, 'Username may contain letters, numbers, and underscores.');
  const address = text(input.address, 'Residence', 80);
  if (!residences.includes(address)) throw new ApiError(400, 'Choose a residence from the list.');
  const avatar = input.avatar ?? defaultAvatar;
  if (typeof avatar !== 'string' || !avatars.some(option => option.id === avatar)) throw new ApiError(400, 'Choose a valid avatar.');
  return { email, username, full_name: text(input.full_name, 'Full name', 120), address, avatar };
}
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) throw new ApiError(401, 'Please log in to continue.');
  return user;
}
export type HistoryFilters = {
  from?: string; to?: string; minMinutes?: number; maxMinutes?: number; type?: string; exercise?: string;
};
export function historyFilters(params: URLSearchParams): HistoryFilters {
  const date = (key: string) => {
    const value = params.get(key) || undefined;
    if (value && (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value))
      throw new ApiError(400, `${key} must be a valid date (YYYY-MM-DD).`);
    return value;
  };
  const minutes = (key: string) => {
    const value = params.get(key);
    if (value === null || value === '') return undefined;
    if (!/^\d+$/.test(value) || Number(value) > 1440) throw new ApiError(400, `${key} must be a whole number between 0 and 1440.`);
    return Number(value);
  };
  const from = date('from'), to = date('to');
  const minMinutes = minutes('minMinutes'), maxMinutes = minutes('maxMinutes');
  if (from && to && from > to) throw new ApiError(400, 'Start date must be on or before end date.');
  if (minMinutes !== undefined && maxMinutes !== undefined && minMinutes > maxMinutes) throw new ApiError(400, 'Minimum duration must not exceed maximum duration.');
  const type = params.get('type') || undefined;
  if (type && !['strength', 'cardio', 'mixed', 'unclassified'].includes(type)) throw new ApiError(400, 'Choose a valid workout type.');
  const exercise = (params.get('exercise') || '').trim();
  if (exercise.length > 120) throw new ApiError(400, 'Exercise search must be at most 120 characters.');
  return { from, to, minMinutes, maxMinutes, type, exercise: exercise || undefined };
}

const cardioExercise = `EXISTS (SELECT 1 FROM workout_exercises we JOIN exercises e ON e.id = we.exercise_id WHERE we.workout_id = w.id AND LOWER(e.equipment_type) LIKE '%cardio%')`;
const strengthExercise = `EXISTS (SELECT 1 FROM workout_exercises we JOIN exercises e ON e.id = we.exercise_id WHERE we.workout_id = w.id AND LOWER(e.equipment_type) NOT LIKE '%cardio%')`;
const workoutType = `CASE WHEN ${cardioExercise} AND ${strengthExercise} THEN 'mixed' WHEN ${cardioExercise} THEN 'cardio' WHEN ${strengthExercise} THEN 'strength' ELSE 'unclassified' END`;

type WorkoutRow = {
  id: number; date: string; duration_minutes: number | null; workout_type: string;
};
export function workouts(userId: number, saved = false, filters: HistoryFilters = {}) {
  const conditions: string[] = [];
  const values: (string | number)[] = [userId];
  if (filters.from) { conditions.push('w.date >= ?'); values.push(filters.from); }
  if (filters.to) { conditions.push('w.date <= ?'); values.push(filters.to); }
  if (filters.minMinutes !== undefined) { conditions.push('w.duration_minutes >= ?'); values.push(filters.minMinutes); }
  if (filters.maxMinutes !== undefined) { conditions.push('w.duration_minutes <= ?'); values.push(filters.maxMinutes); }
  if (filters.type) { conditions.push(`(${workoutType}) = ?`); values.push(filters.type); }
  if (filters.exercise) {
    conditions.push(`EXISTS (SELECT 1 FROM workout_exercises we JOIN exercises e ON e.id = we.exercise_id WHERE we.workout_id = w.id AND INSTR(LOWER(e.name), LOWER(?)) > 0)`);
    values.push(filters.exercise);
  }
  const rows = db.prepare(`SELECT w.*, u.username AS owner_username, ${workoutType} AS workout_type FROM workouts w JOIN users u ON u.id = w.user_id
    ${saved ? 'JOIN saved_workouts s ON s.workout_id = w.id' : ''}
    WHERE ${saved ? 's.user_id = ? AND (w.user_id = s.user_id OR u.is_public = 1)' : 'w.user_id = ? AND w.is_template = 0'}
    ${conditions.length ? 'AND ' + conditions.join(' AND ') : ''}
    ORDER BY w.date DESC, COALESCE(w.start_time, '') DESC, w.id DESC`).all(...values) as WorkoutRow[];
  const exercises = db.prepare(`SELECT we.id, e.name, eq.name AS equipment_name, we.sets, we.reps, we.weight,
    CASE WHEN LOWER(e.equipment_type) = 'cardio' AND we.weight IS NULL THEN 1 ELSE 0 END AS is_cardio
    FROM workout_exercises we JOIN exercises e ON e.id = we.exercise_id LEFT JOIN equipment eq ON eq.id = we.equipment_id WHERE we.workout_id = ? ORDER BY we.id`);
  return rows.map(w => ({
    ...w,
    exercises: (exercises.all(w.id) as { weight: number | null }[]).map(e => (saved || (w as any).is_template ? { ...e, weight: null } : e)),
  }));
}