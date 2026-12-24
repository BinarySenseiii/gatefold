import { describe, expect, it } from 'vitest';
import { track } from '@/testing/tracks';
import { blend, keyDistance, mixOrder, pull, spotOf, tempoDistance } from './dj';

describe('mixing', () => {
  it('puts keys on the wheel, however they are written', () => {
    expect(spotOf('C major')).toEqual({ hour: 8, minor: false });
    expect(spotOf('A minor')).toEqual({ hour: 8, minor: true });
    expect(spotOf('Am')).toEqual({ hour: 8, minor: true });
    expect(spotOf('F# minor')).toEqual({ hour: 11, minor: true });
    expect(spotOf('Gb min')).toEqual({ hour: 11, minor: true });
    expect(spotOf('E flat major')).toEqual({ hour: 5, minor: false });
    expect(spotOf('noise')).toBeNull();
  });

  it('knows which keys sit well together', () => {
    expect(keyDistance('A minor', 'C major')).toBeLessThan(0.2);
    expect(keyDistance('A minor', 'E minor')).toBeLessThan(0.2);
    expect(keyDistance('A minor', 'E flat major')).toBe(1);
    expect(keyDistance('A minor', null)).toBe(0.5);
  });

  it('hears half time and double time as the same pulse', () => {
    expect(pull(70, 140)).toBe(1);
    expect(tempoDistance(174, 87)).toBe(0);
    expect(tempoDistance(120, 123)).toBeLessThan(0.2);
    expect(tempoDistance(120, 160)).toBe(1);
  });

  it('walks from one song to the nearest next one', () => {
    const song = (id: string, bpm: number, key: string) =>
      track(id, { bpm, key, artist: { ref: null, name: id } });
    const start = song('start', 100, 'A minor');
    const rest = [
      song('fast', 132, 'A minor'),
      song('close', 102, 'C major'),
      song('middle', 114, 'E minor'),
    ];
    const order = mixOrder(start, rest, (one) => one).map(({ title }) => title);
    expect(order).toEqual(['Track close', 'Track middle', 'Track fast']);
  });

  it('blends for eight bars, and only bends the tempo a little', () => {
    expect(blend({ bpm: 128, key: null }, { bpm: 124, key: null })).toEqual({
      seconds: 15,
      pace: 128 / 124,
    });
    expect(blend({ bpm: 90, key: null }, { bpm: 120, key: null }).pace).toBe(1);
    expect(blend({ bpm: null, key: null }, { bpm: 120, key: null })).toEqual({
      seconds: 8,
      pace: 1,
    });
  });
});
