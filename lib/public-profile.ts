import db from '@/lib/db';
import { ApiError, type HistoryFilters, workouts } from '@/lib/profile-api';

type Profile = {
  id: number; username: string; full_name: string; avatar: string; is_public: number;
  fitness_goals: string | null; experience_level: string | null;
  preferred_workout_minutes: number | null; workouts_per_week: number | null;
};
export function publicProfile(username: string, viewerId?: number, filters: HistoryFilters = {}) {
  const target = db.prepare(`SELECT id, username, full_name, avatar, is_public, fitness_goals,
    experience_level, preferred_workout_minutes, workouts_per_week FROM users WHERE username = ?`).get(username) as Profile | undefined;
  if (!target) throw new ApiError(404, 'Profile unavailable.');
  const blocked = viewerId && db.prepare(`SELECT 1 FROM blocks WHERE
    (blocker_id = ? AND blocked_id = ?) OR (blocker_id = ? AND blocked_id = ?)`)
    .get(viewerId, target.id, target.id, viewerId);
  if (blocked) throw new ApiError(404, 'Profile unavailable.');
  const friend = viewerId && db.prepare(`SELECT 1 FROM friendships WHERE
    (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)`)
    .get(viewerId, target.id, target.id, viewerId);
  const friendship = viewerId === target.id ? 'self' : friend ? 'friends' : viewerId ? 'can-add' : 'signed-out';
  if (!target.is_public && viewerId !== target.id && !friend) {
    const { id, username, full_name, avatar, is_public } = target;
    return { user: { id, username, full_name, avatar, is_public }, friendship, restricted: true };
  }
  const stats = db.prepare(`SELECT COUNT(*) AS total_workouts, COALESCE(SUM(duration_minutes), 0) AS total_minutes
    FROM workouts WHERE user_id = ? AND is_template = 0`).get(target.id) as { total_workouts: number; total_minutes: number };
  const friends = db.prepare(`SELECT COUNT(*) AS friend_count FROM (
      SELECT friend_id AS id FROM friendships WHERE user_id = ?
      UNION SELECT user_id AS id FROM friendships WHERE friend_id = ?
    ) f WHERE f.id != ? AND NOT EXISTS (
      SELECT 1 FROM blocks WHERE (blocker_id = ? AND blocked_id = f.id) OR (blocked_id = ? AND blocker_id = f.id)
    )`).get(target.id, target.id, target.id, target.id, target.id) as { friend_count: number };
  return {
    user: target,
    friendship,
    restricted: false,
    stats: { ...stats, ...friends },
    // Only summaries are public. Personal logs, email, residence, and precise workout locations stay out.
    workouts: workouts(target.id, false, filters).map(w => ({
      id: w.id, date: w.date, duration_minutes: w.duration_minutes, workout_type: w.workout_type, exercises: w.exercises,
    })),
  };
}
