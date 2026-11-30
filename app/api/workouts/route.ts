import { body, handle, json, requireUser } from '@/lib/profile-api';
import { insertWorkout, validateWorkout } from '@/lib/workouts-api';

export async function POST(request: Request) {
  return handle(async () => {
    const user = await requireUser();
    const input: any = await body(request);
    const isTemplate = input.is_template === true;
    const id = insertWorkout(user.id, validateWorkout(input, isTemplate), isTemplate);
    return json({ id }, 201);
  });
}