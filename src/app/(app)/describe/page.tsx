import type { Metadata } from 'next';
import { Suspense } from 'react';
import { DescribePage } from '@/features/describe/describe-page';

export const metadata: Metadata = {
  title: 'Describe a playlist',
  description: 'Say what you want to hear in your own words and get a playlist.',
};

export default function Page() {
  return (
    <Suspense>
      <DescribePage />
    </Suspense>
  );
}
