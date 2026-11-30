import { ApiError, handle, json, requireUser } from '@/lib/profile-api';
import { getWorkout, saveWorkout, unsaveWorkout, workoutId } from '@/lib/workouts-api';

type Ctx = { params: Promise<{ id: string }> };

export async function POST(_: Request, { params }: Ctx) {
  return handle(async () => {
    const user = await requireUser();
    const id = await workoutId(params);
    if (!getWorkout(id, user.id)) throw new ApiError(404, 'Workout not found.'); // enforces public/private
    return json(saveWorkout(id, user.id));
  });
}

export async function DELETE(_: Request, { params }: Ctx) {
  return handle(async () => {
    const user = await requireUser();
    unsaveWorkout(await workoutId(params), user.id);
    return json({ success: true });
  });
}