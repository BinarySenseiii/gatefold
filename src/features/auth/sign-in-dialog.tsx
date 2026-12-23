'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/ui/dialog';
import { useEdits, useLibrary, useListener } from '../library/library-provider';
import { stopAsking, useAsk, wordsFor } from './ask';
import { SignInFields, SignUpFields } from './forms';

export function SignInDialog({ accountsOpen }: { accountsOpen: boolean }) {
  const ask = useAsk((state) => state.ask);
  const { title, note } = wordsFor(ask?.reason ?? 'plain');
  return (
    <Dialog
      open={ask !== null}
      onOpenChange={(open) => !open && stopAsking()}
      title={accountsOpen ? title : 'Accounts are not set up here'}
      description={
        accountsOpen
          ? `${note} You stay on this page, and the music keeps playing.`
          : 'Saving music needs an account, and this copy of Gatefold has not connected them yet. You can still listen to everything.'
      }
    >
      {accountsOpen ? (
        <Forms />
      ) : (
        <div className="flex justify-end">
          <Button onClick={stopAsking}>Keep listening</Button>
        </div>
      )}
    </Dialog>
  );
}

function Forms() {
  const [joining, setJoining] = useState(false);
  const [done, setDone] = useState(false);
  const { listener } = useListener();
  const loaded = useLibrary((state) => state.status !== 'loading');
  const edits = useEdits();
  const finish = useCallback(() => setDone(true), []);

  useEffect(() => {
    if (!done || !listener || !loaded) return;
    const resume = useAsk.getState().ask?.resume;
    stopAsking();
    if (resume) resume(edits);
    else toast(`Signed in as ${listener.name}`);
  }, [done, listener, loaded, edits]);

  const next = `${location.pathname}${location.search}`;
  return joining ? (
    <SignUpFields next={next} onDone={finish} onSwap={() => setJoining(false)} />
  ) : (
    <SignInFields next={next} onDone={finish} onSwap={() => setJoining(true)} />
  );
}
