'use client';

import { Copy } from 'lucide-react';
import { toast } from 'sonner';
import type { Playlist } from '@/modules/library';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/ui/dialog';
import { SwitchRow } from '@/ui/setting';
import { useLibraryActions, useListener } from '../library/library-provider';
import { copyLink } from '../music/track-menu';

export function ShareDialog({
  playlist,
  open,
  onOpenChange,
}: {
  playlist: Playlist;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { onAccount } = useListener();
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Share ${playlist.title}`}
      description={
        onAccount
          ? undefined
          : 'Sharing needs a database, and this copy of Gatefold has not connected one yet. Your playlist is kept in this browser until then.'
      }
    >
      {onAccount && <Sharing playlist={playlist} />}
      <div className="mt-6 flex justify-end">
        <Button onClick={() => onOpenChange(false)}>Done</Button>
      </div>
    </Dialog>
  );
}

function Sharing({ playlist }: { playlist: Playlist }) {
  const { listener } = useListener();
  const { change, invite, dismiss } = useLibraryActions();
  const { id, sharing } = playlist;
  const { open, key, editors } = sharing;
  const path = `/playlist/${id}`;

  return (
    <>
      <SwitchRow
        title="Anyone with the link can listen"
        note={`They need no account, and see that it is by ${sharing.owner?.name ?? listener?.name}.`}
        joined
        on={open}
        onChange={(on) => void change({ type: 'playlist.open', id, open: on })}
      />
      {open && <LinkRow label="Copy listening link" path={path} />}
      <SwitchRow
        title="Invite people to edit"
        note="Whoever joins can add, remove and reorder tracks."
        joined
        on={key !== null}
        onChange={(on) =>
          void (on ? invite(id) : change({ type: 'playlist.invite', id, key: null }))
        }
      />
      {key && (
        <LinkRow label="Copy invite link" path={`${path}/join?key=${key}`}>
          <Button
            variant="ghost"
            onClick={() =>
              void invite(id).then((kept) => kept && toast('New link made. The old one is off.'))
            }
          >
            Replace link
          </Button>
        </LinkRow>
      )}
      {editors.length > 0 && (
        <section aria-label="People who can edit" className="border-t border-crease pt-5">
          <h3 className="text-sm text-dust">
            Can edit. Removing someone also replaces the invite link.
          </h3>
          <ul className="mt-1">
            {editors.map((editor) => (
              <li key={editor.id} className="flex items-center justify-between gap-4">
                <span className="truncate font-medium">{editor.name}</span>
                <Button
                  variant="ghost"
                  aria-label={`Remove ${editor.name}`}
                  onClick={() =>
                    void dismiss(id, editor.id).then(
                      (kept) => kept && toast(`${editor.name} can no longer edit`),
                    )
                  }
                >
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function LinkRow({
  label,
  path,
  children,
}: {
  label: string;
  path: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="-mt-1 flex flex-wrap items-center gap-3 pb-6">
      <Button variant="outline" onClick={() => void copyLink(path)}>
        <Copy className="size-4" />
        {label}
      </Button>
      {children}
    </div>
  );
}
