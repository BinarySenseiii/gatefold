import { z } from 'zod';
import { isRef, type Ref } from '@/modules/catalog';

export const ROOM_LIMIT = 200;

const ref = z.custom<Ref>(isRef, 'Not a music reference');
const id = z.string().min(1).max(64);
const name = z.string().max(60);
const moment = z.number().finite().min(0);

const item = z.object({ id, ref, by: name });
export type RoomItem = z.infer<typeof item>;

export const roomState = z.object({
  items: z.array(item).max(ROOM_LIMIT),
  cursor: z.number().int().min(-1).max(ROOM_LIMIT),
  playing: z.boolean(),
  position: moment,
  at: moment,
  open: z.boolean(),
  host: id,
  rev: z.number().int().min(0),
  from: id,
});
export type RoomState = z.infer<typeof roomState>;

export const person = z.object({ key: id, id, name, since: moment });
export type RoomPerson = z.infer<typeof person>;

export const SAYINGS = ['Love this', 'Again!', 'Turn it up', 'Who is this?', 'Good night'] as const;
export const saying = z.object({ from: id, say: z.enum(SAYINGS) });

export type Act =
  | { type: 'play' | 'pause' | 'toggle' | 'next' | 'previous' | 'clear' }
  | { type: 'seek'; to: number }
  | { type: 'go'; id: string }
  | { type: 'add'; refs: Ref[]; next?: boolean; now?: boolean }
  | { type: 'remove'; id: string }
  | { type: 'move'; id: string; to: number }
  | { type: 'open'; open: boolean };

export const positionAt = ({ playing, position, at }: RoomState, now: number) =>
  playing ? Math.max(0, position + (now - at) / 1000) : position;

export const isNewer = (one: RoomState, than: RoomState | null) =>
  !than || one.rev > than.rev || (one.rev === than.rev && one.from > than.from);

export const emptyRoom = (host: string, from: string, now: number): RoomState => ({
  items: [],
  cursor: -1,
  playing: false,
  position: 0,
  at: now,
  open: true,
  host,
  rev: 1,
  from,
});

type By = { key: string; name: string };
const RESTART_AFTER = 3;

export function step(state: RoomState, act: Act, by: By, now: number): RoomState {
  const { items, cursor } = state;
  const here = positionAt(state, now);
  const next = (change: Partial<RoomState>): RoomState => ({
    ...state,
    position: here,
    at: now,
    ...change,
    rev: state.rev + 1,
    from: by.key,
  });
  const go = (to: number) =>
    to >= 0 && to < items.length ? next({ cursor: to, position: 0, playing: true }) : state;

  switch (act.type) {
    case 'play':
    case 'pause':
    case 'toggle': {
      const playing = act.type === 'toggle' ? !state.playing : act.type === 'play';
      return cursor < 0 || playing === state.playing ? state : next({ playing });
    }
    case 'seek':
      return cursor < 0 ? state : next({ position: Math.max(0, act.to) });
    case 'next':
      return cursor + 1 < items.length
        ? go(cursor + 1)
        : cursor < 0
          ? state
          : next({ playing: false, position: 0 });
    case 'previous':
      return here > RESTART_AFTER || cursor <= 0 ? next({ position: 0 }) : go(cursor - 1);
    case 'go':
      return go(items.findIndex((one) => one.id === act.id));
    case 'add': {
      const room = ROOM_LIMIT - items.length;
      const added = act.refs
        .slice(0, room)
        .map((ref): RoomItem => ({ id: crypto.randomUUID(), ref, by: by.name }));
      if (!added.length) return state;
      const at = act.next || act.now ? cursor + 1 : items.length;
      const all = items.toSpliced(at, 0, ...added);
      const idle = cursor < 0 || (!state.playing && cursor === items.length - 1 && here === 0);
      return act.now || idle
        ? next({ items: all, cursor: at, position: 0, playing: true })
        : next({ items: all });
    }
    case 'remove': {
      const at = items.findIndex((one) => one.id === act.id);
      if (at < 0 || at === cursor) return state;
      return next({ items: items.toSpliced(at, 1), cursor: at < cursor ? cursor - 1 : cursor });
    }
    case 'move': {
      const from = items.findIndex((one) => one.id === act.id);
      if (from < 0) return state;
      const current = items[cursor]?.id;
      const [moved] = items.slice(from, from + 1);
      const all = items.toSpliced(from, 1);
      all.splice(Math.min(Math.max(act.to, 0), all.length), 0, moved!);
      return next({ items: all, cursor: all.findIndex((one) => one.id === current) });
    }
    case 'clear':
      return next({ items: items.slice(0, cursor + 1) });
    case 'open':
      return next({ open: act.open });
  }
}
