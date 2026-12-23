'use client';

import { useState } from 'react';
import type { Ref } from '@/modules/catalog';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/ui/dialog';
import { Field } from '@/ui/field';
import { useEdits, useNewPlaylist } from '../library/library-provider';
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
  const { createPlaylist } = useEdits();
  const { newSmartPlaylist } = useNewPlaylist();
  const [title, setTitle] = useState('');
  const [error, setError] = useState<string>();
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const name = title.trim();
        if (!name) {
          setError('Give it a name');
          return;
        }
        onDone();
        if (refs.length) createPlaylist({ title: name, refs, said: `Added to ${name}` });
        else createPlaylist({ title: name, open: true });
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
