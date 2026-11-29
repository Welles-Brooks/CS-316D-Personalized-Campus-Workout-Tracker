import { PublicProfile } from '@/app/components/public-profile';

export const instant = false;

export default async function PublicProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  return <PublicProfile key={username} username={username} />;
}
