import { handle, historyFilters, json } from '@/lib/profile-api';
import { publicProfile } from '@/lib/public-profile';
import { getCurrentUser } from '@/lib/session';

export async function GET(request: Request, context: { params: Promise<{ username: string }> }) {
  return handle(async () => {
    const viewer = await getCurrentUser();
    const { username } = await context.params;
    return json(publicProfile(username, viewer?.id, historyFilters(new URL(request.url).searchParams)));
  });
}
