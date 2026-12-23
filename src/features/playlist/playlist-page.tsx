'use client';

import {
  Copy,
  GripVertical,
  Link2,
  LogOut,
  MoreHorizontal,
  Pencil,
  Trash2,
  UserRoundPlus,
} from 'lucide-react';
import { Reorder, useDragControls } from 'motion/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { toast } from 'sonner';
import type { Track } from '@/modules/catalog';
import { drop, type Playlist } from '@/modules/library';
import { getPlayback } from '@/modules/playback/react';
import { BlankRows } from '@/ui/blank';
import { Button, buttonVariants } from '@/components/ui/button';
import { Confirm, Dialog } from '@/ui/dialog';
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
import { copyLink } from '../music/track-menu';
import { Mosaic } from './mosaic';
import { ShareDialog } from './share-dialog';
import { SmartPage } from './smart-page';

type Item = Playlist['items'][number];

/**
 * `shared` is what the server found for someone who only has the address. A
 * playlist in the listener's own library wins, because that one is live.
 */
export function PlaylistPage({ id, shared }: { id: string; shared: Playlist | null }) {
  const { listener } = useListener();
  const status = useLibrary((state) => state.status);
  const mine = useLibrary((state) =>
    state.snapshot.playlists.find((candidate) => candidate.id === id),
  );
  if (mine?.rules) return <SmartPage playlist={mine} rules={mine.rules} />;
  if (mine) return <Open playlist={mine} />;
  if (shared?.sharing.role === 'listener') return <Open playlist={shared} />;
  if (!listener)
    return (
      <div className="gutter">
        <SignInPanel title="Sign in to open your playlists" reason="library">
          This one is private, or it does not exist. Playlists stay with the account that made them
          unless their owner shares them.
        </SignInPanel>
      </div>
    );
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
          <Link href="/library?tab=playlists" className={buttonVariants()}>
            See your playlists
          </Link>
        }
      >
        It may have been deleted, or its owner has not shared it with you.
      </Empty>
    </div>
  );
}

const CATCH_UP = 6000;

/** Reads the playlist again every few seconds while it is on screen and others can edit it. */
function useOthersEdits(id: string, together: boolean) {
  const { refresh } = useLibraryActions();
  useEffect(() => {
    if (!together) return;
    const read = () => {
      if (document.visibilityState === 'visible') void refresh(id);
    };
    read();
    const timer = setInterval(read, CATCH_UP);
    document.addEventListener('visibilitychange', read);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', read);
    };
  }, [id, together, refresh]);
}

function byline({ role, owner, editors }: Playlist['sharing'], me: string | undefined) {
  const names = [owner, ...editors]
    .filter((one) => one !== null)
    .map((one) => (one.id === me ? 'you' : one.name));
  if (role === 'listener') return names[0] && `By ${names[0]}`;
  if (names.length < 2) return undefined;
  const shown = names.length > 3 ? [...names.slice(0, 2), `${names.length - 2} others`] : names;
  return `By ${shown.slice(0, -1).join(', ')} and ${shown.at(-1)}`;
}

function Open({ playlist }: { playlist: Playlist }) {
  const router = useRouter();
  const { listener } = useListener();
  const { change, withAccount } = useLibraryActions();
  const [dialog, setDialog] = useState<'edit' | 'delete' | 'share' | 'leave' | null>(null);
  const [dragged, setDragged] = useState<Item[] | null>(null);
  const items = dragged ?? playlist.items;
  const { sharing } = playlist;
  const { role, owner, editors, open } = sharing;
  const together = role === 'editor' || (role === 'owner' && (editors.length > 0 || !!sharing.key));
  useOthersEdits(playlist.id, together);
  const people = new Map([...(owner ? [owner] : []), ...editors].map((one) => [one.id, one.name]));
  const addedBy = ({ by }: Item) =>
    !by || !(role === 'editor' || editors.length)
      ? undefined
      : by === listener?.id
        ? 'added by you'
        : people.has(by)
          ? `added by ${people.get(by)}`
          : undefined;
  const { data, isError, refetch } = useTracks(
    [...new Set(playlist.items.map((item) => item.ref))].sort(),
  );
  const byRef = new Map((data ?? []).map((track) => [track.ref as string, track]));
  const rows = items.map((item) => ({ item, track: byRef.get(item.ref) }));
  const tracks = rows.map((row) => row.track).filter((track) => track !== undefined);
  const missing = data ? playlist.items.length - tracks.length : 0;
  const source = { label: playlist.title, key: `playlist:${playlist.id}` };
  const path = `/playlist/${playlist.id}`;
  const play = (track: Track) => getPlayback().play(tracks, { at: tracks.indexOf(track), source });

  function place(order: Item[], itemId: string) {
    const at = order.findIndex((item) => item.id === itemId);
    for (const { id, position } of drop(order, at))
      void change({ type: 'playlist.move', id: playlist.id, itemId: id, position });
  }

  const remove = (itemId: string) =>
    void change({ type: 'playlist.remove', id: playlist.id, itemIds: [itemId] });

  /** Works for a guest too, who signs in on the way. */
  const copy = () =>
    withAccount('copy', (actions) => {
      const made = actions.createPlaylist(
        role === 'owner' ? `${playlist.title} copy`.slice(0, 100) : playlist.title,
        playlist.items.map((item) => item.ref),
        playlist.description,
      );
      if (!made) return;
      router.push(`/playlist/${made}`);
      toast(role === 'owner' ? 'Playlist duplicated' : 'A copy is in your playlists');
    });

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
            {role === 'listener' ? (
              <IconButton
                label="Copy link"
                className="absolute! top-5 right-4 sm:top-7 sm:right-6"
                onClick={() => void copyLink(path)}
              >
                <Link2 className="size-5" />
              </IconButton>
            ) : (
              <Dropdown
                trigger={
                  <IconButton
                    label="More for this playlist"
                    tip={false}
                    className="absolute! top-5 right-4 sm:top-7 sm:right-6"
                  >
                    <MoreHorizontal className="size-5" />
                  </IconButton>
                }
              >
                {role === 'owner' && (
                  <MenuItem icon={<Pencil />} onSelect={() => setDialog('edit')}>
                    Edit details
                  </MenuItem>
                )}
                <MenuItem icon={<Copy />} onSelect={copy}>
                  {role === 'owner' ? 'Duplicate' : 'Save a copy'}
                </MenuItem>
                {open && (
                  <MenuItem icon={<Link2 />} onSelect={() => void copyLink(path)}>
                    Copy link
                  </MenuItem>
                )}
                <MenuLine />
                {role === 'owner' ? (
                  <MenuItem icon={<Trash2 />} onSelect={() => setDialog('delete')}>
                    Delete playlist
                  </MenuItem>
                ) : (
                  <MenuItem icon={<LogOut />} onSelect={() => setDialog('leave')}>
                    Leave playlist
                  </MenuItem>
                )}
              </Dropdown>
            )}
            <div>
              <h1 className="line-clamp-4 pr-12 pb-[0.1em] text-3xl spine wrap-break-word">
                {playlist.title}
              </h1>
              {playlist.description && (
                <p className="mt-4 max-w-md whitespace-pre-line text-dust">
                  {playlist.description}
                </p>
              )}
              {byline(sharing, listener?.id) && (
                <p className="mt-4 text-lg">{byline(sharing, listener?.id)}</p>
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
              {role === 'owner' && (
                <Button
                  variant="outline"
                  size="lg"
                  className="px-5!"
                  onClick={() => setDialog('share')}
                >
                  <UserRoundPlus className="size-4.5" />
                  Share
                </Button>
              )}
              {role === 'listener' && (
                <Button variant="outline" size="lg" className="px-5!" onClick={copy}>
                  <Copy className="size-4.5" />
                  Save a copy
                </Button>
              )}
            </div>
          </div>
        </GatefoldFrame>

        <div className="mt-10">
          {!playlist.items.length ? (
            role === 'listener' ? (
              <Empty title="Nothing in here yet">Come back once its owner has added some.</Empty>
            ) : (
              <Empty
                title="Nothing in here yet"
                action={
                  <Link href="/search" className={buttonVariants()}>
                    Search for music
                  </Link>
                }
              >
                Use the menu beside any track, then Add to playlist.
              </Empty>
            )
          ) : isError ? (
            <Empty
              title="The catalogue did not answer"
              action={<Button onClick={() => void refetch()}>Try again</Button>}
            >
              The playlist is safe. Its titles could not be read just now.
            </Empty>
          ) : !data ? (
            <BlankRows rows={Math.min(8, playlist.items.length)} />
          ) : role === 'listener' ? (
            <ol>
              {rows.map(
                ({ item, track }, index) =>
                  track && (
                    <li key={item.id}>
                      <TrackRow track={track} index={index} plays onPlay={() => play(track)} />
                    </li>
                  ),
              )}
            </ol>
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
                      note={addedBy(item)}
                      onPlay={() => play(track)}
                      edits={{
                        up: index > 0 ? () => shift(item.id, -1) : undefined,
                        down: index < items.length - 1 ? () => shift(item.id, 1) : undefined,
                        remove: () => remove(item.id),
                      }}
                    />
                  ) : (
                    <Gone onRemove={() => remove(item.id)} />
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

      <ShareDialog
        playlist={playlist}
        open={dialog === 'share'}
        onOpenChange={(open) => !open && setDialog(null)}
      />
      <Dialog
        open={dialog === 'edit'}
        onOpenChange={(open) => !open && setDialog(null)}
        title="Edit details"
      >
        <EditForm playlist={playlist} onDone={() => setDialog(null)} />
      </Dialog>
      <DeleteDialog
        playlist={playlist}
        open={dialog === 'delete'}
        onOpenChange={(open) => !open && setDialog(null)}
      />
      <Confirm
        open={dialog === 'leave'}
        onOpenChange={(open) => !open && setDialog(null)}
        title={`Leave ${playlist.title}?`}
        description="What you added stays in it. To edit it again you would need a new invite."
      >
        <div className="flex justify-end gap-3">
          <Button variant="ghost" onClick={() => setDialog(null)}>
            Stay
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              setDialog(null);
              router.replace('/library?tab=playlists');
              void change({ type: 'playlist.leave', id: playlist.id }).then(
                (kept) => kept && toast(`Left ${playlist.title}`),
              );
            }}
          >
            Leave playlist
          </Button>
        </div>
      </Confirm>
    </article>
  );
}

export function DeleteDialog({
  playlist,
  open,
  onOpenChange,
}: {
  playlist: Playlist;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const { change } = useLibraryActions();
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
            router.replace('/library?tab=playlists');
            void change({ type: 'playlist.delete', id: playlist.id }).then(
              (kept) => kept && toast(`Deleted ${playlist.title}`),
            );
          }}
        >
          Delete playlist
        </Button>
      </div>
    </Confirm>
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
      whileDrag={{ backgroundColor: 'var(--lift)', zIndex: 2 }}
      className="relative flex items-center rounded-cut"
    >
      <Button
        variant="ghost"
        size="none"
        aria-label={`Move ${label}. Drag, or press the up and down arrow keys.`}
        onPointerDown={(event: PointerEvent) => controls.start(event)}
        onKeyDown={(event: KeyboardEvent) => {
          if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
          event.preventDefault();
          event.stopPropagation();
          onShift(event.key === 'ArrowUp' ? -1 : 1);
        }}
        className="h-11 w-8 cursor-grab touch-none text-dust/70 active:cursor-grabbing"
      >
        <GripVertical className="size-4" />
      </Button>
      <div className="min-w-0 flex-1">{children}</div>
    </Reorder.Item>
  );
}

function Gone({ onRemove }: { onRemove: () => void }) {
  return (
    <div className="flex h-15 items-center justify-between pr-2 text-dust">
      <span>This track was withdrawn at the source.</span>
      <Button variant="ghost" onClick={onRemove}>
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
        <Button variant="ghost" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit">Save details</Button>
      </div>
    </form>
  );
}
