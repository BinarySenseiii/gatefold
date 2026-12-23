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
import { useEffect, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { toLibrary } from '@/lib/address';
import { sourceOf, type Track } from '@/modules/catalog';
import { useTracks } from '@/modules/catalog/react';
import { seenBy, type Playlist } from '@/modules/library';
import { getPlayback } from '@/modules/playback/react';
import { BlankRows } from '@/ui/blank';
import { Button, buttonVariants } from '@/components/ui/button';
import { Empty } from '@/ui/empty';
import { IconButton } from '@/ui/icon-button';
import { Dropdown, MenuItem, MenuLine } from '@/ui/menu';
import { SignInPanel } from '../auth/sign-in-panel';
import { useEdits, useLibrary, useListener } from '../library/library-provider';
import { Missing, OutOfReach, allOutOfReach } from '../music/missing';
import { TrackRow } from '../music/track-list';
import { copyLink } from '../music/track-menu';
import { DeleteDialog, EditDialog, LeaveDialog } from './dialogs';
import { CORNER, PlaylistFrame, sourceFor } from './frame';
import { ShareDialog } from './share-dialog';
import { SmartPage } from './smart-page';

type Item = Playlist['items'][number];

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
          <Link href={toLibrary({ tab: 'playlists' })} className={buttonVariants()}>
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

function useOthersEdits(id: string, live: boolean) {
  const { refresh } = useEdits();
  useEffect(() => {
    if (!live) return;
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
  }, [id, live, refresh]);
}

function Open({ playlist }: { playlist: Playlist }) {
  const { listener } = useListener();
  const { withAccount, moveTrack, removeTrack } = useEdits();
  const [dialog, setDialog] = useState<'edit' | 'delete' | 'share' | 'leave' | null>(null);
  const [dragged, setDragged] = useState<Item[] | null>(null);
  const items = dragged ?? playlist.items;
  const seen = seenBy(playlist, listener?.id ?? null);
  const { may } = seen;
  useOthersEdits(playlist.id, seen.live);
  const found = useTracks(playlist.items.map((item) => item.ref));
  const rows = items.map((item) => ({ item, standing: found.of(item.ref) }));
  const tracks = rows.flatMap(({ standing }) => (standing.is === 'here' ? standing.item : []));
  const source = sourceFor(playlist);
  const path = `/playlist/${playlist.id}`;
  const play = (track: Track) => getPlayback().play(tracks, { at: tracks.indexOf(track), source });

  const remove = (itemId: string) => void removeTrack(playlist.id, itemId);

  const copy = () =>
    withAccount('copy', (edits) =>
      edits.createPlaylist({
        ...seen.copy,
        refs: playlist.items.map((item) => item.ref),
        description: playlist.description,
        open: true,
      }),
    );

  const place = (order: Item[], itemId: string) =>
    void moveTrack(
      playlist.id,
      itemId,
      order[order.findIndex((item) => item.id === itemId) - 1]?.id ?? null,
    );

  function shift(itemId: string, by: 1 | -1) {
    const order = playlist.items.filter((item) => item.id !== itemId);
    const from = playlist.items.findIndex((item) => item.id === itemId);
    const moved = playlist.items[from];
    if (!moved || from + by < 0 || from + by > order.length) return;
    order.splice(from + by, 0, moved);
    place(order, itemId);
  }

  return (
    <article className="gutter pt-6 md:pt-10">
      <div className="max-w-[72rem]">
        <PlaylistFrame
          playlist={playlist}
          refs={playlist.items.map((item) => item.ref)}
          tracks={tracks}
          menu={
            may.editTracks ? (
              <Dropdown
                trigger={
                  <IconButton label="More for this playlist" tip={false} className={CORNER}>
                    <MoreHorizontal className="size-5" />
                  </IconButton>
                }
              >
                {may.editDetails && (
                  <MenuItem icon={<Pencil />} onSelect={() => setDialog('edit')}>
                    Edit details
                  </MenuItem>
                )}
                <MenuItem icon={<Copy />} onSelect={copy}>
                  {seen.copy.label}
                </MenuItem>
                {playlist.sharing.open && (
                  <MenuItem icon={<Link2 />} onSelect={() => void copyLink(path)}>
                    Copy link
                  </MenuItem>
                )}
                <MenuLine />
                {may.delete && (
                  <MenuItem icon={<Trash2 />} onSelect={() => setDialog('delete')}>
                    Delete playlist
                  </MenuItem>
                )}
                {may.leave && (
                  <MenuItem icon={<LogOut />} onSelect={() => setDialog('leave')}>
                    Leave playlist
                  </MenuItem>
                )}
              </Dropdown>
            ) : (
              <IconButton label="Copy link" className={CORNER} onClick={() => void copyLink(path)}>
                <Link2 className="size-5" />
              </IconButton>
            )
          }
          actions={
            may.share ? (
              <Button
                variant="outline"
                size="lg"
                className="px-5!"
                onClick={() => setDialog('share')}
              >
                <UserRoundPlus className="size-4.5" />
                Share
              </Button>
            ) : (
              !may.editTracks && (
                <Button variant="outline" size="lg" className="px-5!" onClick={copy}>
                  <Copy className="size-4.5" />
                  {seen.copy.label}
                </Button>
              )
            )
          }
        >
          {playlist.description && (
            <p className="mt-4 max-w-md whitespace-pre-line text-dust">{playlist.description}</p>
          )}
          {seen.byline && <p className="mt-4 text-lg">{seen.byline}</p>}
        </PlaylistFrame>

        <div className="mt-10">
          {!playlist.items.length ? (
            !may.editTracks ? (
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
          ) : allOutOfReach(found) ? (
            <OutOfReach found={found}>
              The playlist is safe. Its titles could not be read just now.
            </OutOfReach>
          ) : !tracks.length && found.coming ? (
            <BlankRows rows={Math.min(8, playlist.items.length)} />
          ) : !may.editTracks ? (
            <ol>
              {rows.map(
                ({ item, standing }, index) =>
                  standing.is === 'here' && (
                    <li key={item.id}>
                      <TrackRow
                        track={standing.item}
                        index={index}
                        plays
                        onPlay={() => play(standing.item)}
                      />
                    </li>
                  ),
              )}
            </ol>
          ) : (
            <Reorder.Group as="ol" axis="y" values={items} onReorder={setDragged}>
              {rows.map(({ item, standing }, index) => (
                <Row
                  key={item.id}
                  item={item}
                  label={standing.is === 'here' ? standing.item.title : 'Unavailable track'}
                  onDrop={() => {
                    if (dragged) place(dragged, item.id);
                    setDragged(null);
                  }}
                  onShift={(by) => shift(item.id, by)}
                >
                  {standing.is === 'here' ? (
                    <TrackRow
                      track={standing.item}
                      index={index}
                      plays
                      note={seen.credit(item)}
                      onPlay={() => play(standing.item)}
                      edits={{
                        up: index > 0 ? () => shift(item.id, -1) : undefined,
                        down: index < items.length - 1 ? () => shift(item.id, 1) : undefined,
                        remove: () => remove(item.id),
                      }}
                    />
                  ) : standing.is === 'coming' ? (
                    <BlankRows rows={1} />
                  ) : standing.is === 'withdrawn' ? (
                    <Gone onRemove={() => remove(item.id)} />
                  ) : (
                    <p className="flex h-15 items-center text-dust">
                      {sourceOf(item.ref).name} did not answer for this track.
                    </p>
                  )}
                </Row>
              ))}
            </Reorder.Group>
          )}
          {!allOutOfReach(found) && <Missing found={found} />}
        </div>
      </div>

      <ShareDialog
        playlist={playlist}
        open={dialog === 'share'}
        onOpenChange={(open) => !open && setDialog(null)}
      />
      <EditDialog
        playlist={playlist}
        open={dialog === 'edit'}
        onOpenChange={(open) => !open && setDialog(null)}
      />
      <DeleteDialog
        playlist={playlist}
        open={dialog === 'delete'}
        onOpenChange={(open) => !open && setDialog(null)}
      />
      <LeaveDialog
        playlist={playlist}
        open={dialog === 'leave'}
        onOpenChange={(open) => !open && setDialog(null)}
      />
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
