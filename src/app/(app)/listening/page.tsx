import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ListeningPage } from '@/features/listening/listening-page';

export const metadata: Metadata = { title: 'Your listening' };

export default function Page() {
  return (
    <Suspense>
      <ListeningPage />
    </Suspense>
  );
}
