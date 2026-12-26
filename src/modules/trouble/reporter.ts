import { withoutKeys } from '@/lib/site';

export type Report = { error: Error; during: string };
export type Send = (report: Report) => Promise<void>;

const QUIET = 10 * 60_000;
const MOST = 30;
const NOT_OURS = /-extension:\/\/|^Failed to fetch|^Load failed|^NetworkError|^network error/im;

const isExpected = (error: Error & { digest?: unknown }) =>
  ['AbortError', 'TimeoutError', 'CatalogError', 'NotAllowedError'].includes(error.name) ||
  String(error.digest ?? '').startsWith('NEXT_') ||
  NOT_OURS.test(`${error.message}\n${error.stack ?? ''}`);

function clean(error: Error): Error {
  const told = new Error(withoutKeys(error.message).replace(/\S+@\S+\.\S+/g, '[email]'));
  told.name = error.name;
  const [, ...lines] = (error.stack ?? '').split(error.message);
  told.stack = `${told.name}: ${told.message}${withoutKeys(lines.join(''))}`;
  return told;
}

export function createReporter(send: Send, clock = Date.now) {
  const sentAt = new Map<string, number>();
  return async (problem: unknown, during: string): Promise<void> => {
    if (!(problem instanceof Error) || isExpected(problem)) return;
    const error = clean(problem);
    const same = `${error.name} ${error.message}`;
    const now = clock();
    for (const [key, at] of sentAt) if (now - at >= QUIET) sentAt.delete(key);
    if (sentAt.has(same) || sentAt.size >= MOST) return;
    sentAt.set(same, now);
    await send({ error, during: withoutKeys(during) }).catch(() => undefined);
  };
}
