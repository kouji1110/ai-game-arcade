import { decide, parseResults, type Decision } from './index';

/** What the readers decided. Without the server the paper still comes out, as the tortoise would have it. */
export async function loadDecisions(signal: AbortSignal): Promise<{ decisions: Decision[]; online: boolean }> {
  try {
    const res = await fetch('/api/shinbun', { signal: AbortSignal.any([signal, AbortSignal.timeout(5000)]) });
    const results = res.ok ? parseResults(await res.json()) : undefined;
    if (results) return { decisions: decide(results), online: true };
  } catch {
    /* fall through */
  }
  return { decisions: decide({}), online: false };
}
