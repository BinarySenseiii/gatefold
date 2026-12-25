'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { Invite } from '@/modules/library/server';
import { Button, buttonVariants } from '@/components/ui/button';
import { Empty } from '@/ui/empty';
import { count } from '@/ui/format';
import { useEdits } from '../library/library-provider';
import { GatefoldFrame } from '../music/gatefold';
import { Mosaic } from './mosaic';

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
  const { withAccount } = useEdits();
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
    <GatefoldFrame
      title={invite.title}
      cover={<Mosaic refs={invite.first} title={invite.title} />}
      actions={
        invite.joined ? (
          <Link href={path} className={buttonVariants({ size: 'lg' })}>
            Open playlist
          </Link>
        ) : (
          <Button
            size="lg"
            disabled={joining}
            onClick={() =>
              withAccount('join', async (edits) => {
                setJoining(true);
                if (await edits.join({ id, title: invite.title }, inviteKey)) router.replace(path);
                else setJoining(false);
              })
            }
          >
            Join playlist
          </Button>
        )
      }
    >
      <p className="text-lg font-medium">
        {invite.joined
          ? 'You can already edit this playlist'
          : `${invite.owner} invited you to this playlist`}
      </p>
      <p className="mt-1 max-w-md text-dust">
        {invite.tracks ? `${count(invite.tracks, 'track')} so far.` : 'Nothing in it yet.'}{' '}
        {invite.joined
          ? 'It is with your own playlists.'
          : 'Join to add, remove and reorder tracks. The others will see your name beside what you add.'}
      </p>
    </GatefoldFrame>
  );
}
