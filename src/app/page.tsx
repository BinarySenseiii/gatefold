import type { Metadata } from 'next';
import { Landing } from '@/features/landing/landing';

export const metadata: Metadata = {
  title: { absolute: 'Gatefold: flip until something stops you' },
};

/** Rendered on request, because the crate is filled with what is popular now. */
export const dynamic = 'force-dynamic';

export default function Page() {
  return <Landing />;
}
