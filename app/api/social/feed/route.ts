import { handle, json, requireUser } from '@/lib/profile-api';
import { getSocialFeed } from '@/lib/social-api';

export async function GET() {
  return handle(async () => {
    const user = await requireUser();
    return json({ feed: getSocialFeed(user.id) });
  });
}
