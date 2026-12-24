import type { Metadata } from 'next';
import { RoomPage } from '@/features/room/room-page';
import { PhoneTop } from '@/features/shell/nav';
import { supabaseEnv } from '@/modules/auth/env';

export const metadata: Metadata = {
  title: 'A listening room',
  description: 'Someone is playing music for you on Gatefold. Come in and hear it together.',
  robots: { index: false },
};

export default async function Page({ params }: PageProps<'/room/[id]'>) {
  return (
    <>
      <PhoneTop />
      <RoomPage id={(await params).id} live={supabaseEnv} />
    </>
  );
}
