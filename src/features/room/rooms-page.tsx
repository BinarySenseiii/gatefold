'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Button, buttonVariants } from '@/components/ui/button';
import type { Live } from '@/modules/room/live';
import { useCurrentTrack } from '@/modules/playback/react';
import { Empty } from '@/ui/empty';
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
    void enterRoom({ live, id, who: listener, opening: true }).then((inside) => {
      if (!inside)
        toast.error('The room could not be opened. Check your connection and try again.');
    });
    router.push(`/room/${id}`);
  }

  return (
    <div className="gutter pt-3">
      <h1 className="text-2xl heading">Listen with friends</h1>
      {!live ? (
        <Empty title="Rooms are not switched on">
          This copy of Gatefold needs Supabase connected before people can listen together.
        </Empty>
      ) : (
        <>
          <ol className="mt-6 grid gap-3.5 @3xl:grid-cols-3">
            {STEPS.map(([title, note], at) => (
              <li key={title} className="rounded-xl bg-panel p-6">
                <span
                  aria-hidden
                  className="grid size-10 place-items-center rounded-full bg-glow font-medium text-night"
                >
                  {at + 1}
                </span>
                <h2 className="mt-5 text-lg font-medium">{title}</h2>
                <p className="mt-1 text-dust">{note}</p>
              </li>
            ))}
          </ol>
          <div className="mt-7">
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
