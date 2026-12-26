import { createReporter, type Send } from './reporter';

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
let service: Send | undefined;

const reporter = createReporter(async (trouble) => {
  const { sentry } = await import('./sentry');
  service ??= sentry(dsn!);
  await service(trouble);
});

export const troubleIsReported = Boolean(dsn) && process.env.NODE_ENV === 'production';

export async function report(problem: unknown, during: string): Promise<void> {
  if (troubleIsReported) await reporter(problem, during);
}
