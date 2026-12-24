import type { Metadata } from 'next';
import { DownloadsPage } from '@/features/downloads/downloads-page';

export const metadata: Metadata = {
  title: 'Downloads',
  description: 'Music and episodes kept on this device, to play with no internet.',
  robots: { index: false },
};

export default function Page() {
  return <DownloadsPage />;
}
