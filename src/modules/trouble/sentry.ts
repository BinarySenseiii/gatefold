import { BrowserClient, defaultStackParser, makeFetchTransport, Scope } from '@sentry/browser';
import type { Send } from './reporter';

export function sentry(dsn: string): Send {
  const client = new BrowserClient({
    dsn,
    transport: makeFetchTransport,
    stackParser: defaultStackParser,
    integrations: [],
    sendClientReports: false,
    environment: process.env.NEXT_PUBLIC_VERCEL_ENV || 'production',
    release: process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA,
    dataCollection: { userInfo: false },
  });
  client.init();
  return async ({ error, during }) => {
    const scope = new Scope();
    scope.setClient(client);
    scope.setTransactionName(during);
    scope.setTag('side', typeof window === 'undefined' ? 'server' : 'browser');
    if (typeof window !== 'undefined')
      scope.addEventProcessor((event) => ({
        ...event,
        request: { headers: { 'User-Agent': navigator.userAgent } },
      }));
    scope.captureException(error);
    await client.flush(2000);
  };
}
