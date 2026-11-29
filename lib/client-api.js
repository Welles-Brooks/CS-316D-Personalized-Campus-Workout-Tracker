// Shared browser API client. Never expose framework HTML or raw JSON parser errors to users.
export async function api(url, method = 'GET', data) {
  const response = await fetch(url, {
    method,
    cache: 'no-store',
    ...(data === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }),
  });
  if (response.ok && response.status === 204) return null;
  const endpoint = url.split('?')[0];
  const fallback = `${endpoint} failed (HTTP ${response.status}). Please try again.`;
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error(response.ok ? `${endpoint} returned an invalid response. Please try again.` : fallback);
  }
  if (!response.ok) throw new Error(typeof result?.error === 'string' ? result.error : fallback);
  return result;
}
