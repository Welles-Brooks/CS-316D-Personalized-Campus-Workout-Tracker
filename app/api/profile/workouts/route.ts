import { handle, historyFilters, json, requireUser, workouts } from '@/lib/profile-api';
export async function GET(request: Request) {
  return handle(async () => {
    const user = await requireUser();
    return json({ workouts: workouts(user.id, false, historyFilters(new URL(request.url).searchParams)) });
  });
}
