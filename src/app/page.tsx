import type { Metadata } from 'next';
import { Landing } from '@/features/landing/landing';

export const metadata: Metadata = {
  title: { absolute: 'Gatefold: every record has its own light' },
};

export const dynamic = 'force-dynamic';

export default function Page() {
  return <Landing />;
}
