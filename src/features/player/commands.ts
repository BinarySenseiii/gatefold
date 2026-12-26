import {
  Disc3,
  Gauge,
  Heart,
  ListMusic,
  TextQuote,
  Maximize2,
  Pause,
  Play,
  Repeat,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  type LucideIcon,
} from 'lucide-react';
import { isPodcast, type Track } from '@/modules/catalog';
import {
  isGoing,
  skipOf,
  type Playback,
  type PlaybackSettings,
  type Repeat as RepeatMode,
  type Status,
} from '@/modules/playback';

export type Now = {
  track: Track | null;
  status: Status;
  settings: PlaybackSettings;
  liked: boolean;
  fullPlayer: boolean;
};

export type Means = {
  playback: Playback;
  like(track: Track): void;
  toggleQueue(): void;
  toggleWords(): void;
  toggleFullPlayer(): void;
  togglePalette(): void;
};

export type PlayerNow = Pick<Now, 'track' | 'status' | 'settings'>;
export type PlayerMeans = Pick<Means, 'playback'>;

type CommandFor<Needs, Knows> = {
  id: string;
  what: string;
  key: { code: string; shift?: true; mod?: true; written: string[][] };
  needs?: 'track' | 'episode' | 'full player';
  name: (now: Knows) => string;
  palette?: {
    says?: (now: Knows) => string;
    words: string;
    icon: (now: Knows) => LucideIcon;
  };
  run: (means: Needs, now: Knows) => void;
};
export type Command = CommandFor<Means, Now>;

const going = ({ status }: PlayerNow) => isGoing(status);

const NEXT_REPEAT: Record<RepeatMode, RepeatMode> = { off: 'all', all: 'one', one: 'off' };
const REPEATING: Record<RepeatMode, string> = {
  off: 'Repeat',
  all: 'Repeating the queue',
  one: 'Repeating this track',
};

export const isEpisode = ({ track }: Pick<Now, 'track'>) => track !== null && isPodcast(track.ref);

const skip =
  (to: 'back' | 'forward') =>
  ({ playback }: PlayerMeans, { track }: PlayerNow) =>
    playback.seek(
      playback.clock.getState().position + (to === 'back' ? -1 : 1) * skipOf(track)[to],
    );

export const SPEEDS = [1, 1.2, 1.5, 1.75, 2, 0.8] as const;
export const speedWritten = (rate: number) => `${rate}×`;
const nextSpeed = (rate: number) =>
  SPEEDS[(SPEEDS.findIndex((one) => one === rate) + 1) % SPEEDS.length]!;
const louder =
  (by: number) =>
  ({ playback }: PlayerMeans, { settings }: PlayerNow) =>
    playback.set({ volume: Math.min(1, Math.max(0, settings.volume + by)), muted: false });

export const TRANSPORT = {
  toggle: {
    id: 'toggle',
    what: 'Play or pause',
    key: { code: 'Space', written: [['Space']] },
    needs: 'track',
    name: (now) => (going(now) ? 'Pause' : 'Play'),
    palette: { words: 'resume stop', icon: (now) => (going(now) ? Pause : Play) },
    run: ({ playback }) => playback.toggle(),
  },
  next: {
    id: 'next',
    what: 'Next track',
    key: { code: 'ArrowRight', shift: true, written: [['Shift', '→']] },
    needs: 'track',
    name: () => 'Next',
    palette: { says: () => 'Next track', words: 'skip', icon: () => SkipForward },
    run: ({ playback }) => playback.next(),
  },
  previous: {
    id: 'previous',
    what: 'Previous track',
    key: { code: 'ArrowLeft', shift: true, written: [['Shift', '←']] },
    needs: 'track',
    name: () => 'Previous',
    palette: { says: () => 'Previous track', words: 'back', icon: () => SkipBack },
    run: ({ playback }) => playback.previous(),
  },
  forward: {
    id: 'forward',
    what: 'Skip a little',
    key: { code: 'ArrowRight', written: [['→']] },
    needs: 'track',
    name: (now) => (isEpisode(now) ? 'Forward thirty seconds' : 'Forward ten seconds'),
    run: skip('forward'),
  },
  back: {
    id: 'back',
    what: 'Skip a little',
    key: { code: 'ArrowLeft', written: [['←']] },
    needs: 'track',
    name: (now) => (isEpisode(now) ? 'Back fifteen seconds' : 'Back ten seconds'),
    run: skip('back'),
  },
  speed: {
    id: 'speed',
    what: 'Change speed, in podcasts',
    key: { code: 'KeyP', written: [['P']] },
    needs: 'episode',
    name: ({ settings }) => `Speed ${speedWritten(settings.speech)}`,
    palette: {
      says: ({ settings }) => `Play at ${speedWritten(nextSpeed(settings.speech))}`,
      words: 'speed faster slower rate',
      icon: () => Gauge,
    },
    run: ({ playback }, { settings }) => playback.set({ speech: nextSpeed(settings.speech) }),
  },
  mute: {
    id: 'mute',
    what: 'Mute',
    key: { code: 'KeyM', written: [['M']] },
    name: ({ settings }) => (settings.muted ? 'Unmute' : 'Mute'),
    palette: {
      words: 'volume sound',
      icon: ({ settings }) => (settings.muted ? Volume2 : VolumeX),
    },
    run: ({ playback }, { settings }) => playback.set({ muted: !settings.muted }),
  },
  shuffle: {
    id: 'shuffle',
    what: 'Shuffle',
    key: { code: 'KeyS', written: [['S']] },
    name: () => 'Shuffle',
    palette: {
      says: ({ settings }) => (settings.shuffle ? 'Turn shuffle off' : 'Turn shuffle on'),
      words: 'random',
      icon: () => Shuffle,
    },
    run: ({ playback }, { settings }) => playback.set({ shuffle: !settings.shuffle }),
  },
  repeat: {
    id: 'repeat',
    what: 'Change repeat',
    key: { code: 'KeyR', written: [['R']] },
    name: ({ settings }) => REPEATING[settings.repeat],
    palette: {
      says: ({ settings }) =>
        ({ off: 'Turn repeat off', all: 'Repeat the queue', one: 'Repeat this track' })[
          NEXT_REPEAT[settings.repeat]
        ],
      words: 'loop again',
      icon: () => Repeat,
    },
    run: ({ playback }, { settings }) => playback.set({ repeat: NEXT_REPEAT[settings.repeat] }),
  },
} as const satisfies Record<string, CommandFor<PlayerMeans, PlayerNow>>;
export type TransportId = keyof typeof TRANSPORT;

export const COMMANDS = [
  TRANSPORT.toggle,
  TRANSPORT.next,
  TRANSPORT.previous,
  TRANSPORT.forward,
  TRANSPORT.back,
  TRANSPORT.speed,
  {
    id: 'louder',
    what: 'Volume, in the full player',
    key: { code: 'ArrowUp', written: [['↑']] },
    needs: 'full player',
    name: () => 'Louder',
    run: louder(0.05),
  },
  {
    id: 'quieter',
    what: 'Volume, in the full player',
    key: { code: 'ArrowDown', written: [['↓']] },
    needs: 'full player',
    name: () => 'Quieter',
    run: louder(-0.05),
  },
  TRANSPORT.mute,
  TRANSPORT.shuffle,
  TRANSPORT.repeat,
  {
    id: 'dj',
    what: 'DJ mode',
    key: { code: 'KeyD', written: [['D']] },
    name: () => 'DJ mode',
    palette: {
      says: ({ settings }) => (settings.dj ? 'Turn DJ mode off' : 'Turn DJ mode on'),
      words: 'blend mix tempo key crossfade',
      icon: () => Disc3,
    },
    run: ({ playback }, { settings }) => playback.set({ dj: !settings.dj }),
  },
  {
    id: 'like',
    what: 'Like the playing track',
    key: { code: 'KeyL', written: [['L']] },
    needs: 'track',
    name: ({ liked }) => (liked ? 'Unlike' : 'Like'),
    palette: {
      says: ({ liked, track }) => `${liked ? 'Unlike' : 'Like'} ${track?.title ?? 'this track'}`,
      words: 'favourite favorite save heart',
      icon: () => Heart,
    },
    run: ({ like }, { track }) => track && like(track),
  },
  {
    id: 'queue',
    what: 'Show what is next',
    key: { code: 'KeyQ', written: [['Q']] },
    name: () => 'Up next',
    palette: { says: () => 'Show what is next', words: 'queue', icon: () => ListMusic },
    run: ({ toggleQueue }) => toggleQueue(),
  },
  {
    id: 'words',
    what: 'Follow the words',
    key: { code: 'KeyW', written: [['W']] },
    needs: 'track',
    name: () => 'Words',
    palette: {
      says: () => 'Follow the words',
      words: 'lyrics transcript text',
      icon: () => TextQuote,
    },
    run: ({ toggleWords }) => toggleWords(),
  },
  {
    id: 'full-player',
    what: 'Open the full player',
    key: { code: 'KeyF', written: [['F']] },
    needs: 'track',
    name: ({ fullPlayer }) => (fullPlayer ? 'Close the full player' : 'Open the full player'),
    palette: { words: 'big record cover', icon: () => Maximize2 },
    run: ({ toggleFullPlayer }) => toggleFullPlayer(),
  },
  {
    id: 'palette',
    what: 'Search and commands',
    key: {
      code: 'KeyK',
      mod: true,
      written: [
        ['Ctrl', 'K'],
        ['⌘', 'K'],
      ],
    },
    name: () => 'Search and commands',
    run: ({ togglePalette }) => togglePalette(),
  },
] as const satisfies Command[];

export type CommandId = (typeof COMMANDS)[number]['id'];

const all: readonly Command[] = COMMANDS;

export const command = (id: CommandId): Command => all.find((one) => one.id === id)!;

export const applies = ({ needs }: Command, now: Now) =>
  needs === 'track'
    ? now.track !== null
    : needs === 'episode'
      ? isEpisode(now)
      : needs === 'full player'
        ? now.fullPlayer
        : true;

type Press = Pick<KeyboardEvent, 'code' | 'shiftKey' | 'ctrlKey' | 'metaKey' | 'altKey'>;

export function commandFor(press: Press, now: Now): Command | null {
  const mod = press.ctrlKey || press.metaKey;
  const fits = all.filter(
    ({ key }) => key.code === press.code && Boolean(key.mod) === mod && !(press.altKey && !mod),
  );
  const found =
    fits.find(({ key }) => Boolean(key.shift) === press.shiftKey) ??
    fits.find(({ key }) => !key.shift);
  return found && applies(found, now) ? found : null;
}

export const writtenKey = (id: CommandId) => command(id).key.written[0]!.join(' ');

export function keyList(): { what: string; keys: string[][] }[] {
  const lines = new Map<string, string[][]>();
  for (const { what, key } of all) lines.set(what, [...(lines.get(what) ?? []), ...key.written]);
  return [...lines].map(([what, keys]) => ({ what, keys }));
}

export const paletteCommands = (now: Now) =>
  all.flatMap((one) =>
    one.palette && applies(one, now)
      ? {
          command: one,
          label: (one.palette.says ?? one.name)(now),
          words: one.palette.words,
          icon: one.palette.icon(now),
        }
      : [],
  );
