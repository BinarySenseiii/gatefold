import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Front, FrontPending } from '@/features/home/front';
import { Hello, PickUp } from '@/features/home/hello';
import { MadeForYou } from '@/features/home/made-for-you';
import { PhoneTop } from '@/features/shell/nav';

export const metadata: Metadata = { title: 'Home' };

export const dynamic = 'force-dynamic';

export default function HomePage() {
  return (
    <>
      <PhoneTop />
      <Hello />
      <MadeForYou />
      <PickUp />
      <Suspense fallback={<FrontPending />}>
        <Front />
      </Suspense>
    </>
  );
}
