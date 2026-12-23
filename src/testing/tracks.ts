import type { Track } from '@/modules/catalog';

export function track(id: string, change: Partial<Track> = {}): Track {
  return {
    ref: `audius:${id}`,
    title: `Track ${id}`,
    artist: { ref: 'audius:artist', name: 'Test Artist' },
    album: null,
    artwork: null,
    duration: 200,
    genre: 'Jazz',
    mood: null,
    bpm: null,
    key: null,
    plays: null,
    releasedAt: null,
    licence: { label: 'CC BY 4.0', url: null },
    sourceUrl: 'https://example.test',
    streamUrl: `https://stream.test/${id}`,
    ...change,
  };
}

export const tracks = (...ids: string[]) => ids.map((id) => track(id));
