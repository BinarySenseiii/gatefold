import type { Metadata } from 'next';
import { PlaylistPage } from '@/features/playlist/playlist-page';

export const metadata: Metadata = { title: 'Playlist' };

export default async function Page({ params }: PageProps<'/playlist/[id]'>) {
  return <PlaylistPage id={(await params).id} />;
}
