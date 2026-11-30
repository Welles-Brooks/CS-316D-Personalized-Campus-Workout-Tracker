import { ApiError, handle, json, requireUser } from '@/lib/profile-api';
import { getExerciseStats } from '@/lib/workouts-api';

export async function GET(request: Request) {
  return handle(async () => {
    const user = await requireUser();
    const exerciseId = Number(new URL(request.url).searchParams.get('exerciseId'));
    if (!Number.isInteger(exerciseId) || exerciseId < 1) throw new ApiError(400, 'Choose a valid exercise.');
    return json(getExerciseStats(user.id, exerciseId));
  });
}