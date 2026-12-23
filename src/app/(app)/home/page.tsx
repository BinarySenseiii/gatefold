import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Front, FrontPending } from '@/features/home/front';
import { Hello, PickUp } from '@/features/home/hello';
import { MadeForYou } from '@/features/home/made-for-you';
import { PhoneTop } from '@/features/shell/nav';

export const metadata: Metadata = { title: 'Home' };

/** Never baked into the build: a provider outage then would be served for hours. */
export const dynamic = 'force-dynamic';

export default function HomePage() {
  return (
    <>
      <PhoneTop />
      <Hello />
      <PickUp />
      <MadeForYou />
      <Suspense fallback={<FrontPending />}>
        <Front />
      </Suspense>
    </>
  );
}
