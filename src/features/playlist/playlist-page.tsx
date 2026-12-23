'use client';

import { Copy, GripVertical, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import { Reorder, useDragControls } from 'motion/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { toast } from 'sonner';
import { between, type Playlist } from '@/modules/library';
import { getPlayback } from '@/modules/playback/react';
import { BlankRows } from '@/ui/blank';
import { Button, buttonStyle } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { Empty } from '@/ui/empty';
import { Field } from '@/ui/field';
import { count, runningTime } from '@/ui/format';
import { IconButton } from '@/ui/icon-button';
import { Dropdown, MenuItem, MenuLine } from '@/ui/menu';
import { useTracks } from '../library/library-page';
import { SignInPanel } from '../auth/sign-in-panel';
import { useLibrary, useLibraryActions, useListener } from '../library/library-provider';
import { GatefoldFrame } from '../music/gatefold';
import { PlayAll, ShuffleAll } from '../music/play-buttons';
import { TrackRow } from '../music/track-list';
import { Mosaic } from './mosaic';

type Item = Playlist['items'][number];

export function PlaylistPage({ id }: { id: string }) {
  const { listener } = useListener();
  const status = useLibrary((state) => state.status);
  const playlist = useLibrary((state) =>
    state.snapshot.playlists.find((candidate) => candidate.id === id),
  );
  if (!listener)
    return (
      <div className="gutter">
        <SignInPanel title="Sign in to open your playlists" reason="library">
          Playlists are private to the account that made them.
        </SignInPanel>
      </div>
    );
  if (playlist) return <Open playlist={playlist} />;
  if (status === 'loading')
    return (
      <div className="gutter pt-10">
        <BlankRows />
      </div>
    );
  return (
    <div className="gutter">
      <Empty
        title="That playlist is not in your library"
        action={
          <Link href="/library?tab=playlists" className={buttonStyle('solid')}>
            See your playlists
          </Link>
        }
      >
        It may have been deleted, or it belongs to another account.
      </Empty>
    </div>
  );
}

function Open({ playlist }: { playlist: Playlist }) {
  const router = useRouter();
  const { change, createPlaylist } = useLibraryActions();
  const [dialog, setDialog] = useState<'edit' | 'delete' | null>(null);
  const [dragged, setDragged] = useState<Item[] | null>(null);
  const items = dragged ?? playlist.items;
  const { data, isError, refetch } = useTracks(
    [...new Set(playlist.items.map((item) => item.ref))].sort(),
  );
  const byRef = new Map((data ?? []).map((track) => [track.ref as string, track]));
  const rows = items.map((item) => ({ item, track: byRef.get(item.ref) }));
  const tracks = rows.map((row) => row.track).filter((track) => track !== undefined);
  const missing = data ? playlist.items.length - tracks.length : 0;
  const source = { label: playlist.title, key: `playlist:${playlist.id}` };

  function place(order: Item[], itemId: string) {
    const at = order.findIndex((item) => item.id === itemId);
    const position = between(order[at - 1]?.position ?? null, order[at + 1]?.position ?? null);
    void change({ type: 'playlist.move', id: playlist.id, itemId, position });
  }

  function shift(itemId: string, by: 1 | -1) {
    const order = [...playlist.items];
    const from = order.findIndex((item) => item.id === itemId);
    const [moved] = order.splice(from, 1);
    if (!moved || from + by < 0 || from + by > order.length) return;
    order.splice(from + by, 0, moved);
    place(order, itemId);
  }

  return (
    <article className="gutter pt-6 md:pt-10">
      <div className="max-w-[72rem]">
        <GatefoldFrame
          cover={<Mosaic refs={playlist.items.map((item) => item.ref)} title={playlist.title} />}
        >
          <div className="flex h-full flex-col justify-between gap-8 p-6 sm:p-9">
            <div>
              <h1 className="line-clamp-4 pb-[0.1em] text-3xl spine wrap-break-word">
                {playlist.title}
              </h1>
              {playlist.description && (
                <p className="mt-4 max-w-md whitespace-pre-line text-dust">
                  {playlist.description}
                </p>
              )}
              <p className="mt-4 flex gap-5 text-dust figures">
                <span>{count(playlist.items.length, 'track')}</span>
                {tracks.length > 0 && (
                  <span>{runningTime(tracks.reduce((sum, track) => sum + track.duration, 0))}</span>
                )}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <PlayAll tracks={tracks} source={source} size="lg" />
              <ShuffleAll tracks={tracks} source={source} size="lg" />
              <Dropdown
                trigger={
                  <IconButton label="More for this playlist" tip={false} size="lg">
                    <MoreHorizontal className="size-5" />
                  </IconButton>
                }
                align="start"
              >
                <MenuItem icon={<Pencil />} onSelect={() => setDialog('edit')}>
                  Edit details
                </MenuItem>
                <MenuItem
                  icon={<Copy />}
                  onSelect={() => {
                    const copy = createPlaylist(
                      `${playlist.title} copy`.slice(0, 100),
                      playlist.items.map((item) => item.ref),
                      playlist.description,
                    );
                    if (!copy) return;
                    router.push(`/playlist/${copy}`);
                    toast('Playlist duplicated');
                  }}
                >
                  Duplicate
                </MenuItem>
                <MenuLine />
                <MenuItem icon={<Trash2 />} onSelect={() => setDialog('delete')}>
                  Delete playlist
                </MenuItem>
              </Dropdown>
            </div>
          </div>
        </GatefoldFrame>

        <div className="mt-10">
          {!playlist.items.length ? (
            <Empty
              title="Nothing in here yet"
              action={
                <Link href="/search" className={buttonStyle('solid')}>
                  Search for music
                </Link>
              }
            >
              Use the menu beside any track, then Add to playlist.
            </Empty>
          ) : isError ? (
            <Empty
              title="The catalogue did not answer"
              action={<Button onClick={() => void refetch()}>Try again</Button>}
            >
              Your playlist is safe. Its titles could not be read just now.
            </Empty>
          ) : !data ? (
            <BlankRows rows={Math.min(8, playlist.items.length)} />
          ) : (
            <Reorder.Group as="ol" axis="y" values={items} onReorder={setDragged}>
              {rows.map(({ item, track }, index) => (
                <Row
                  key={item.id}
                  item={item}
                  label={track?.title ?? 'Unavailable track'}
                  onDrop={() => {
                    if (dragged) place(dragged, item.id);
                    setDragged(null);
                  }}
                  onShift={(by) => shift(item.id, by)}
                >
                  {track ? (
                    <TrackRow
                      track={track}
                      index={index}
                      plays
                      onPlay={() =>
                        getPlayback().play(tracks, { at: tracks.indexOf(track), source })
                      }
                      edits={{
                        up: index > 0 ? () => shift(item.id, -1) : undefined,
                        down: index < items.length - 1 ? () => shift(item.id, 1) : undefined,
                        remove: () =>
                          void change({
                            type: 'playlist.remove',
                            id: playlist.id,
                            itemIds: [item.id],
                          }),
                      }}
                    />
                  ) : (
                    <Gone
                      onRemove={() =>
                        void change({
                          type: 'playlist.remove',
                          id: playlist.id,
                          itemIds: [item.id],
                        })
                      }
                    />
                  )}
                </Row>
              ))}
            </Reorder.Group>
          )}
          {missing > 0 && (
            <p className="mt-5 text-sm text-dust">
              {count(missing, 'track')} can no longer be streamed from the source.
            </p>
          )}
        </div>
      </div>

      <Dialog
        open={dialog === 'edit'}
        onOpenChange={(open) => !open && setDialog(null)}
        title="Edit details"
      >
        <EditForm playlist={playlist} onDone={() => setDialog(null)} />
      </Dialog>
      <Dialog
        open={dialog === 'delete'}
        onOpenChange={(open) => !open && setDialog(null)}
        title={`Delete ${playlist.title}?`}
        description="The playlist goes for good. The tracks in it stay wherever else you saved them."
      >
        <div className="flex justify-end gap-3">
          <Button tone="quiet" onClick={() => setDialog(null)}>
            Keep it
          </Button>
          <Button
            tone="danger"
            onClick={() => {
              setDialog(null);
              router.replace('/library?tab=playlists');
              void change({ type: 'playlist.delete', id: playlist.id }).then(
                (kept) => kept && toast(`Deleted ${playlist.title}`),
              );
            }}
          >
            Delete playlist
          </Button>
        </div>
      </Dialog>
    </article>
  );
}

function Row({
  item,
  label,
  onDrop,
  onShift,
  children,
}: {
  item: Item;
  label: string;
  onDrop: () => void;
  onShift: (by: 1 | -1) => void;
  children: ReactNode;
}) {
  const controls = useDragControls();
  return (
    <Reorder.Item
      value={item}
      as="li"
      dragListener={false}
      dragControls={controls}
      onDragEnd={onDrop}
      whileDrag={{ backgroundColor: 'rgb(34 34 34)', zIndex: 2 }}
      className="relative flex items-center rounded-cut"
    >
      <button
        type="button"
        aria-label={`Move ${label}. Drag, or press the up and down arrow keys.`}
        onPointerDown={(event: PointerEvent) => controls.start(event)}
        onKeyDown={(event: KeyboardEvent) => {
          if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
          event.preventDefault();
          event.stopPropagation();
          onShift(event.key === 'ArrowUp' ? -1 : 1);
        }}
        className="grid h-11 w-8 shrink-0 cursor-grab touch-none place-items-center text-dust/60 hover:text-ink active:cursor-grabbing"
      >
        <GripVertical className="size-4" />
      </button>
      <div className="min-w-0 flex-1">{children}</div>
    </Reorder.Item>
  );
}

function Gone({ onRemove }: { onRemove: () => void }) {
  return (
    <div className="flex h-15 items-center justify-between pr-2 text-dust">
      <span>This track was withdrawn at the source.</span>
      <Button tone="quiet" onClick={onRemove}>
        Remove
      </Button>
    </div>
  );
}

function EditForm({ playlist, onDone }: { playlist: Playlist; onDone: () => void }) {
  const { change } = useLibraryActions();
  const [title, setTitle] = useState(playlist.title);
  const [description, setDescription] = useState(playlist.description);
  const error = title.trim() ? undefined : 'Give it a name';
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (error) return;
        void change({
          type: 'playlist.edit',
          id: playlist.id,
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
        <Button tone="quiet" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit">Save details</Button>
      </div>
    </form>
  );
}
