import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Front, FrontPending } from '@/features/home/front';
import { Hello, PickUp } from '@/features/home/hello';
import { MadeForYou } from '@/features/home/made-for-you';

export const metadata: Metadata = { title: 'Home' };

export const dynamic = 'force-dynamic';

export default function HomePage() {
  return (
    <>
      <Hello />
      <MadeForYou />
      <PickUp />
      <Suspense fallback={<FrontPending />}>
        <Front />
      </Suspense>
    </>
  );
}
