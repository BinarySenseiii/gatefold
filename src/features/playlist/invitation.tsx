'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import type { Invite } from '@/modules/library/server';
import { Button, buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Empty } from '@/ui/empty';
import { count } from '@/ui/format';
import { useLibraryActions } from '../library/library-provider';
import { GatefoldFrame } from '../music/gatefold';
import { Mosaic } from './mosaic';

/** Joining always takes a press, so opening a link never changes anything by itself. */
export function Invitation({
  id,
  inviteKey,
  invite,
}: {
  id: string;
  inviteKey: string;
  invite: Invite | null;
}) {
  const router = useRouter();
  const { withAccount } = useLibraryActions();
  const [joining, setJoining] = useState(false);
  const path = `/playlist/${id}`;

  if (!invite)
    return (
      <Empty
        title="This invite no longer works"
        action={
          <Link href="/home" className={buttonVariants()}>
            Go to the music
          </Link>
        }
      >
        The owner may have replaced the link or turned invites off. Ask them for a new one.
      </Empty>
    );
  return (
    <div className="max-w-[72rem] pt-6 md:pt-10">
      <GatefoldFrame cover={<Mosaic refs={invite.first} title={invite.title} />}>
        <div className="flex h-full flex-col justify-between gap-8 p-6 sm:p-9">
          <div>
            <p className="text-lg">
              {invite.joined
                ? 'You can already edit this playlist'
                : `${invite.owner} invited you to`}
            </p>
            <h1 className="mt-3 line-clamp-4 pb-[0.1em] text-3xl spine wrap-break-word">
              {invite.title}
            </h1>
            <p className="mt-4 max-w-md text-dust">
              {invite.tracks ? `${count(invite.tracks, 'track')} so far.` : 'Nothing in it yet.'}{' '}
              {invite.joined
                ? 'It is with your own playlists.'
                : 'Join to add, remove and reorder tracks. The others will see your name beside what you add.'}
            </p>
          </div>
          {invite.joined ? (
            <Link href={path} className={cn(buttonVariants({ size: 'lg' }), 'self-start')}>
              Open playlist
            </Link>
          ) : (
            <Button
              size="lg"
              className="self-start"
              disabled={joining}
              onClick={() =>
                withAccount('join', async (actions) => {
                  setJoining(true);
                  if (await actions.join(id, inviteKey)) {
                    toast(`You can now edit ${invite.title}`);
                    router.replace(path);
                  } else setJoining(false);
                })
              }
            >
              Join playlist
            </Button>
          )}
        </div>
      </GatefoldFrame>
    </div>
  );
}
