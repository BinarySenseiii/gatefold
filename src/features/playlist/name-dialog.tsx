'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import type { Ref } from '@/modules/catalog';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/ui/dialog';
import { Field } from '@/ui/field';
import { useLibraryActions } from '../library/library-provider';
import { setUi, useUi } from '../shell/ui-store';

export function NewPlaylistDialog() {
  const naming = useUi((state) => state.naming);
  const close = () => setUi({ naming: null });
  return (
    <Dialog open={naming !== null} onOpenChange={(open) => !open && close()} title="New playlist">
      {naming && <NewPlaylistForm refs={naming.refs as Ref[]} onDone={close} />}
    </Dialog>
  );
}

function NewPlaylistForm({ refs, onDone }: { refs: Ref[]; onDone: () => void }) {
  const router = useRouter();
  const { createPlaylist, newSmartPlaylist } = useLibraryActions();
  const [title, setTitle] = useState('');
  const [error, setError] = useState<string>();
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!title.trim()) {
          setError('Give it a name');
          return;
        }
        const id = createPlaylist(title.trim(), refs);
        onDone();
        if (!id) return;
        if (refs.length) toast(`Added to ${title.trim()}`);
        else router.push(`/playlist/${id}`);
      }}
    >
      <Field
        label="Name"
        value={title}
        error={error}
        maxLength={100}
        autoFocus
        onChange={(event) => {
          setTitle(event.target.value);
          setError(undefined);
        }}
      />
      <div className="mt-7 flex flex-wrap items-center justify-end gap-3">
        {!refs.length && (
          <Button
            variant="ghost"
            className="mr-auto pl-0!"
            onClick={() => {
              onDone();
              newSmartPlaylist();
            }}
          >
            Make a smart one
          </Button>
        )}
        <Button variant="ghost" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit">Create playlist</Button>
      </div>
    </form>
  );
}
