import type { Metadata } from 'next';
import { z } from 'zod';
import { getDb } from '@/db/client';
import { Invitation } from '@/features/playlist/invitation';
import { getAccount } from '@/modules/auth/server';
import { readInvite } from '@/modules/library/server';

export const metadata: Metadata = {
  title: 'Invitation',
  robots: { index: false },
  // The address holds the key, so it is never passed on to another site.
  referrer: 'no-referrer',
};

const asked = z.object({ id: z.uuid(), key: z.string().min(1).max(64) });

export default async function Page({ params, searchParams }: PageProps<'/playlist/[id]/join'>) {
  const { id } = await params;
  const { key } = await searchParams;
  const parsed = asked.safeParse({ id, key });
  const db = getDb();
  const account = await getAccount();
  const invite =
    db && parsed.success
      ? await readInvite(db, account?.id ?? null, parsed.data.id, parsed.data.key)
      : null;
  return (
    <div className="gutter">
      <Invitation id={id} inviteKey={parsed.data?.key ?? ''} invite={invite} />
    </div>
  );
}
