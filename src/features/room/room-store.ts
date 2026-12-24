import { toast } from 'sonner';
import { create } from 'zustand';
import type { Track } from '@/modules/catalog';
import { tracksByRef } from '@/modules/catalog/react';
import type { Playback } from '@/modules/playback';
import { conduct, engine } from '@/modules/playback/react';
import { measureClock } from '@/modules/room/clock';
import { openChannel, type Live } from '@/modules/room/live';
import { createRoom, type Room } from '@/modules/room/room';

const LETTERS = 'abcdefghijkmnpqrstuvwxyz23456789';
export const newRoomId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(20)), (one) => LETTERS[one % 32]).join('');
export const isRoomId = (id: string) => /^[a-z2-9]{20}$/.test(id);

type State = { room: Room | null; joining: string | null };
export const useRoom = create<State>(() => ({ room: null, joining: null }));

let handBack: (() => void) | null = null;
const PLAYED_AT_ONCE = 50;

const askTime = async () => {
  const response = await fetch('/api/time', { cache: 'no-store' });
  return ((await response.json()) as { now: number }).now;
};

function conductor(room: Room): Partial<Playback> {
  const refs = (tracks: Track[]) => tracks.map((track) => track.ref);
  const on = (uid: string, act: (id: string) => void) => {
    const item = room.itemFor(uid);
    if (item) act(item.id);
  };
  const raw = engine();
  return {
    play(tracks, { at = 0 } = {}) {
      const chosen = at === 0 ? tracks.slice(0, PLAYED_AT_ONCE) : tracks.slice(at, at + 1);
      if (room.act({ type: 'add', refs: refs(chosen), now: true })) toast('Playing for everyone');
    },
    playNext: (tracks) => void room.act({ type: 'add', refs: refs(tracks), next: true }),
    addToQueue: (tracks) => void room.act({ type: 'add', refs: refs(tracks) }),
    toggle: () => void room.act({ type: 'toggle' }),
    pause: () => void room.act({ type: 'pause' }),
    next: () => void room.act({ type: 'next' }),
    previous: () => void room.act({ type: 'previous' }),
    seek: (to) => void room.act({ type: 'seek', to }),
    jumpTo: (uid) => on(uid, (id) => room.act({ type: 'go', id })),
    removeFromQueue: (uid) => on(uid, (id) => room.act({ type: 'remove', id })),
    moveInQueue: (uid, to) => on(uid, (id) => room.act({ type: 'move', id, to })),
    clearQueue: () => void room.act({ type: 'clear' }),
    set(change) {
      const { volume, muted, eq, bass, level, ...others } = change;
      const mine = Object.fromEntries(
        Object.entries({ volume, muted, eq, bass, level }).filter(([, one]) => one !== undefined),
      );
      if (Object.keys(mine).length) raw.set(mine);
      if (Object.keys(others).length) toast('In a room, everyone hears the same order and speed.');
    },
  };
}

type Enter = {
  live: Live;
  id: string;
  who: { id: string; name: string };
  opening: boolean;
};

export async function enterRoom({ live, id, who, opening }: Enter): Promise<void> {
  if (useRoom.getState().joining === id || useRoom.getState().room?.id === id) return;
  leaveRoom();
  useRoom.setState({ joining: id });
  const playback = engine();
  const { queue } = playback.state.getState();
  const current = queue.items[queue.cursor];
  const [ahead, channel] = await Promise.all([measureClock(askTime), openChannel(live, id)]);
  if (useRoom.getState().joining !== id) return channel.leave();
  const now = () => Date.now() + ahead;
  const room = createRoom({
    id,
    me: { key: crypto.randomUUID(), id: who.id, name: who.name, since: now() },
    channel,
    playback,
    now,
    findTracks: async (refs) => (await tracksByRef.ask(refs)).here,
    opening: opening
      ? {
          refs: current
            ? queue.items.slice(queue.cursor, queue.cursor + 100).map((item) => item.track.ref)
            : [],
          position: current ? playback.position() : 0,
        }
      : null,
    refused: (name) =>
      toast(name ? `${name} is choosing the music in here.` : 'The host is choosing the music.'),
  });
  handBack = conduct(conductor(room));
  useRoom.setState({ room, joining: null });
}

export function leaveRoom(): void {
  const { room } = useRoom.getState();
  handBack?.();
  handBack = null;
  room?.leave();
  useRoom.setState({ room: null, joining: null });
}
