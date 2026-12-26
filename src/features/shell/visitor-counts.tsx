'use client';

import { Analytics, type BeforeSendEvent } from '@vercel/analytics/react';
import { usePathname } from 'next/navigation';
import { withoutKeys } from '@/lib/site';

const clean = (event: BeforeSendEvent) => ({ ...event, url: withoutKeys(event.url) });

export function VisitorCounts() {
  const page = withoutKeys(usePathname());
  return <Analytics route={page} path={page} beforeSend={clean} />;
}
