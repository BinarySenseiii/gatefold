import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS } from '@/modules/playback';
import { track } from '@/testing/tracks';
import {
  COMMANDS,
  applies,
  command,
  commandFor,
  keyList,
  paletteCommands,
  type Command,
  type Means,
  type Now,
} from './commands';

const idle: Now = {
  track: null,
  status: 'idle',
  settings: DEFAULT_SETTINGS,
  liked: false,
  fullPlayer: false,
};
const playing: Now = { ...idle, track: track('a'), status: 'playing' };
const press = (code: string, held: Partial<KeyboardEvent> = {}) => ({
  code,
  shiftKey: false,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  ...held,
});
const all: readonly Command[] = COMMANDS;

function means() {
  const set = vi.fn();
  const seek = vi.fn();
  const like = vi.fn();
  const playback = { set, seek, clock: { getState: () => ({ position: 40, duration: 200 }) } };
  return { set, seek, like, means: { playback, like } as unknown as Means };
}

describe('player commands', () => {
  it('gives no key to two commands', () => {
    const keys = all.map(
      ({ key }) => `${key.mod ? 'mod ' : ''}${key.shift ? 'shift ' : ''}${key.code}`,
    );
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('answers to every key it lists', () => {
    const everything = { ...playing, fullPlayer: true };
    const episode = { ...everything, track: track('x', { ref: 'podcast:7/70' }) };
    for (const one of all) {
      const held = { shiftKey: Boolean(one.key.shift), metaKey: Boolean(one.key.mod) };
      const now = one.needs === 'episode' ? episode : everything;
      expect(commandFor(press(one.key.code, held), now)?.id, one.id).toBe(one.id);
    }
    const listed = keyList().flatMap(({ keys }) => keys);
    expect(listed).toHaveLength(all.flatMap(({ key }) => key.written).length);
  });

  it('puts keys that do two halves of one thing on one line', () => {
    expect(keyList().find(({ what }) => what === 'Skip a little')?.keys).toEqual([['→'], ['←']]);
  });

  it('tells keys apart by what is held with them', () => {
    expect(commandFor(press('ArrowRight'), playing)?.id).toBe('forward');
    expect(commandFor(press('ArrowRight', { shiftKey: true }), playing)?.id).toBe('next');
    expect(commandFor(press('KeyM', { shiftKey: true }), playing)?.id).toBe('mute');
    expect(commandFor(press('KeyR', { ctrlKey: true }), playing)).toBeNull();
    expect(commandFor(press('ArrowLeft', { altKey: true }), playing)).toBeNull();
    expect(commandFor(press('KeyK'), playing)).toBeNull();
  });

  it('leaves alone what does not apply', () => {
    expect(commandFor(press('Space'), idle)).toBeNull();
    expect(commandFor(press('KeyM'), idle)?.id).toBe('mute');
    expect(commandFor(press('ArrowUp'), playing)).toBeNull();
    expect(commandFor(press('ArrowUp'), { ...playing, fullPlayer: true })?.id).toBe('louder');
    expect(paletteCommands(idle).every((entry) => applies(entry.command, idle))).toBe(true);
  });

  it.each(['playing', 'loading', 'paused'] as const)(
    'says the same on the button and in the palette while %s',
    (status) => {
      const now = { ...playing, status };
      const entry = paletteCommands(now).find((one) => one.command.id === 'toggle');
      expect(entry?.label).toBe(command('toggle').name(now));
      expect(entry?.label).toBe(status === 'paused' ? 'Play' : 'Pause');
    },
  );

  it('goes round the ways to repeat, and says what comes next', () => {
    const { set, means: act } = means();
    let settings = DEFAULT_SETTINGS;
    const said: string[] = [];
    for (let i = 0; i < 3; i++) {
      const now = { ...playing, settings };
      said.push(paletteCommands(now).find((one) => one.command.id === 'repeat')!.label);
      command('repeat').run(act, now);
      settings = { ...settings, ...set.mock.lastCall![0] };
    }
    expect(said).toEqual(['Repeat the queue', 'Repeat this track', 'Turn repeat off']);
    expect(settings.repeat).toBe('off');
  });

  it('keeps volume within bounds, and turning it up ends a mute', () => {
    const { set, means: act } = means();
    const loud = { ...playing, settings: { ...DEFAULT_SETTINGS, volume: 0.98, muted: true } };
    command('louder').run(act, loud);
    expect(set).toHaveBeenLastCalledWith({ volume: 1, muted: false });
  });

  it('skips from where the song is', () => {
    const { seek, means: act } = means();
    command('back').run(act, playing);
    expect(seek).toHaveBeenCalledWith(30);
  });

  it('skips further through speech, and changes its speed', () => {
    const { means: act, seek, set } = means();
    const episode = { ...playing, track: track('x', { ref: 'podcast:7/70' }) };
    command('back').run(act, episode);
    command('forward').run(act, episode);
    expect(seek.mock.calls).toEqual([[25], [70]]);
    expect(command('back').name(episode)).toBe('Back fifteen seconds');
    command('speed').run(act, episode);
    expect(set).toHaveBeenCalledWith({ speech: 1.2 });
    expect(commandFor(press('KeyP'), playing)).toBeNull();
  });
});
