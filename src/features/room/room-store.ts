import { toast } from 'sonner';
import { create } from 'zustand';
import { tracksByRef } from '@/modules/catalog/react';
import { conduct, engine } from '@/modules/playback/react';
import { measureClock } from '@/modules/room/clock';
import { openChannel, type Live } from '@/modules/room/live';
import { createRoom, type Room, type RoomHost } from '@/modules/room/room';

const LETTERS = 'abcdefghijkmnpqrstuvwxyz23456789';
export const newRoomId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(20)), (one) => LETTERS[one % 32]).join('');
export const isRoomId = (id: string) => /^[a-z2-9]{20}$/.test(id);

type State = { room: Room | null; joining: string | null };
export const useRoom = create<State>(() => ({ room: null, joining: null }));

let handBack: (() => void) | null = null;

const askTime = async () => {
  const response = await fetch('/api/time', { cache: 'no-store' });
  return ((await response.json()) as { now: number }).now;
};

const host: RoomHost = {
  refused: (name) =>
    toast(name ? `${name} is choosing the music in here.` : 'The host is choosing the music.'),
  playingForAll: () => toast('Playing for everyone'),
  sameForAll: () => toast('In a room, everyone hears the same order and speed.'),
};

function whatIsOn() {
  const playback = engine();
  const { queue } = playback.state.getState();
  if (!queue.items[queue.cursor]) return { refs: [], position: 0 };
  return {
    refs: queue.items.slice(queue.cursor, queue.cursor + 100).map((item) => item.track.ref),
    position: playback.position(),
  };
}

type Enter = {
  live: Live;
  id: string;
  who: { id: string; name: string };
  opening: boolean;
};

export async function enterRoom({ live, id, who, opening }: Enter): Promise<boolean> {
  if (useRoom.getState().joining === id || useRoom.getState().room?.id === id) return true;
  leaveRoom();
  useRoom.setState({ joining: id });
  const answers = await Promise.all([measureClock(askTime), openChannel(live, id)]).catch(
    () => null,
  );
  const wanted = useRoom.getState().joining === id;
  if (!answers || !wanted) {
    answers?.[1].leave();
    if (wanted) useRoom.setState({ joining: null });
    return !wanted;
  }
  const [ahead, channel] = answers;
  const now = () => Date.now() + ahead;
  const room = createRoom({
    id,
    me: { key: crypto.randomUUID(), id: who.id, name: who.name, since: now() },
    channel,
    playback: engine(),
    now,
    findTracks: tracksByRef.ask,
    opening: opening ? whatIsOn() : null,
    host,
  });
  handBack = conduct(room.controls);
  useRoom.setState({ room, joining: null });
  return true;
}

export function leaveRoom(): void {
  const { room } = useRoom.getState();
  handBack?.();
  handBack = null;
  room?.leave();
  useRoom.setState({ room: null, joining: null });
}
