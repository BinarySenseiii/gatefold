'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toLibrary } from '@/lib/address';
import type { Playlist } from '@/modules/library';
import { Button } from '@/components/ui/button';
import { Confirm, Dialog } from '@/ui/dialog';
import { Field } from '@/ui/field';
import { count } from '@/ui/format';
import { useEdits } from '../library/library-provider';

type Props = { playlist: Playlist; open: boolean; onOpenChange: (open: boolean) => void };

export function DeleteDialog({ playlist, open, onOpenChange }: Props) {
  const router = useRouter();
  const { deletePlaylist } = useEdits();
  const others = playlist.sharing.editors.length;
  return (
    <Confirm
      open={open}
      onOpenChange={onOpenChange}
      title={`Delete ${playlist.title}?`}
      description={
        others
          ? `It goes for good, for you and for the ${count(others, 'other person', 'other people')} who can edit it.`
          : 'The playlist goes for good. The tracks in it stay wherever else you saved them.'
      }
    >
      <div className="flex justify-end gap-3">
        <Button variant="ghost" onClick={() => onOpenChange(false)}>
          Keep it
        </Button>
        <Button
          variant="destructive"
          onClick={() => {
            onOpenChange(false);
            router.replace(toLibrary({ tab: 'playlists' }));
            void deletePlaylist(playlist);
          }}
        >
          Delete playlist
        </Button>
      </div>
    </Confirm>
  );
}

export function LeaveDialog({ playlist, open, onOpenChange }: Props) {
  const router = useRouter();
  const { leave } = useEdits();
  return (
    <Confirm
      open={open}
      onOpenChange={onOpenChange}
      title={`Leave ${playlist.title}?`}
      description="What you added stays in it. To edit it again you would need a new invite."
    >
      <div className="flex justify-end gap-3">
        <Button variant="ghost" onClick={() => onOpenChange(false)}>
          Stay
        </Button>
        <Button
          variant="destructive"
          onClick={() => {
            onOpenChange(false);
            router.replace(toLibrary({ tab: 'playlists' }));
            void leave(playlist);
          }}
        >
          Leave playlist
        </Button>
      </div>
    </Confirm>
  );
}

export function EditDialog({ playlist, open, onOpenChange }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Edit details">
      <EditForm playlist={playlist} onDone={() => onOpenChange(false)} />
    </Dialog>
  );
}

function EditForm({ playlist, onDone }: { playlist: Playlist; onDone: () => void }) {
  const { editDetails } = useEdits();
  const [title, setTitle] = useState(playlist.title);
  const [description, setDescription] = useState(playlist.description);
  const error = title.trim() ? undefined : 'Give it a name';
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (error) return;
        void editDetails(playlist.id, {
          title: title.trim(),
          description: description.trim(),
        });
        onDone();
      }}
      className="space-y-6"
    >
      <Field
        label="Name"
        value={title}
        error={error}
        maxLength={100}
        autoFocus
        onChange={(event) => setTitle(event.target.value)}
      />
      <Field
        label="Description"
        value={description}
        maxLength={500}
        onChange={(event) => setDescription(event.target.value)}
      />
      <div className="flex justify-end gap-3">
        <Button variant="ghost" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit">Save details</Button>
      </div>
    </form>
  );
}
