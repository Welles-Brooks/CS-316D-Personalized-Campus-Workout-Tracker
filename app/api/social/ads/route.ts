import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/session';
import { getFeedAds } from '@/lib/social-api';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const ads = getFeedAds();
  return NextResponse.json({ ads });
}