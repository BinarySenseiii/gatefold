import type { Metadata } from 'next';
import { RoomsPage } from '@/features/room/rooms-page';
import { supabaseEnv } from '@/modules/auth/env';

export const metadata: Metadata = {
  title: 'Listen together',
  description: 'Open a room, send the link, and hear the same song at the same second.',
};

export default function Page() {
  return <RoomsPage live={supabaseEnv} />;
}
