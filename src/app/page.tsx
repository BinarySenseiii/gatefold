import type { Metadata } from 'next';
import { Landing } from '@/features/landing/landing';

export const metadata: Metadata = {
  title: { absolute: 'Gatefold: flip until something stops you' },
};

export const dynamic = 'force-dynamic';

export default function Page() {
  return <Landing />;
}
