'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button, buttonVariants } from '@/components/ui/button';
import type { Live } from '@/modules/room/live';
import { useCurrentTrack } from '@/modules/playback/react';
import { Empty } from '@/ui/empty';
import { Folded } from '@/ui/folded';
import { SignInPanel } from '../auth/sign-in-panel';
import { useListener } from '../library/library-provider';
import { enterRoom, newRoomId, useRoom } from './room-store';

const STEPS = [
  ['Open a room', 'It starts with whatever you are playing now.'],
  ['Send the link', 'Your friends need no account to listen.'],
  ['Hear it together', 'Same song, same second. Anyone can add what comes next.'],
] as const;

export function RoomsPage({ live }: { live: Live | null }) {
  const { listener } = useListener();
  const { room, joining } = useRoom();
  const router = useRouter();
  const track = useCurrentTrack();

  function open() {
    if (!live || !listener) return;
    const id = newRoomId();
    void enterRoom({ live, id, who: listener, opening: true });
    router.push(`/room/${id}`);
  }

  return (
    <div className="gutter pt-4 md:pt-6">
      <Folded text="Together" />
      {!live ? (
        <Empty title="Rooms are not switched on">
          This copy of Gatefold needs Supabase connected before people can listen together.
        </Empty>
      ) : (
        <>
          <ol className="mt-12 grid gap-x-10 gap-y-9 @3xl:grid-cols-3">
            {STEPS.map(([title, note], at) => (
              <li key={title}>
                <span aria-hidden className="block spine text-3xl text-label figures">
                  {at + 1}
                </span>
                <h2 className="mt-2 spine text-2xl">{title}</h2>
                <p className="mt-2 max-w-xs text-lg text-dust">{note}</p>
              </li>
            ))}
          </ol>
          <div className="mt-14">
            {room ? (
              <Link href={`/room/${room.id}`} className={buttonVariants({ size: 'lg' })}>
                Back to your room
              </Link>
            ) : listener ? (
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                <Button size="lg" disabled={joining !== null} onClick={open}>
                  Open a room
                </Button>
                {track && <p className="text-dust">Starts with {track.title}.</p>}
              </div>
            ) : (
              <SignInPanel title="Sign in to open a room" reason="room">
                Anyone with your link can come in and listen, with or without an account.
              </SignInPanel>
            )}
          </div>
        </>
      )}
    </div>
  );
}
