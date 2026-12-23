import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LibraryPage } from '@/features/library/library-page';
import { PhoneTop } from '@/features/shell/nav';

export const metadata: Metadata = { title: 'Library' };

export default function Page() {
  return (
    <Suspense>
      <PhoneTop />
      <LibraryPage />
    </Suspense>
  );
}
