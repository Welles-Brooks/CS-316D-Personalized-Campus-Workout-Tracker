import { History } from '@/app/components/profile-ui';

export const instant = false;
export default async function HistoryPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const query = new URLSearchParams();
  for (const key of ['from', 'to', 'minMinutes', 'maxMinutes', 'type', 'exercise']) {
    if (typeof params[key] === 'string') query.set(key, params[key]);
  }
  return <History initialQuery={query.toString()} />;
}
