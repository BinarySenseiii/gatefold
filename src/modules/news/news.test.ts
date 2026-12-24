import { describe, expect, it } from 'vitest';
import type { Playlist } from '@/modules/library';
import { track } from '@/testing/tracks';
import { howLongAgo, newsFrom } from '.';

const NOW = Date.parse('2026-12-23T12:00:00Z');
const ago = (hours: number) => new Date(NOW - hours * 3_600_000).toISOString();
const item = (id: string, by: string | null, hours: number) => ({
  id,
  ref: 'audius:x' as const,
  position: id,
  at: ago(hours),
  by,
});
const playlist = (change: Partial<Playlist> = {}): Playlist => ({
  id: 'p1',
  title: 'Road trip',
  description: '',
  createdAt: ago(500),
  updatedAt: ago(1),
  rules: null,
  items: [],
  sharing: {
    role: 'owner',
    owner: { id: 'me', name: 'Me' },
    open: false,
    key: null,
    editors: [{ id: 'bo', name: 'Bo', at: ago(30) }],
  },
  ...change,
});
const read = (change: Partial<Parameters<typeof newsFrom>[0]> = {}) =>
  newsFrom({
    snapshot: { playlists: [], seenAt: null },
    me: 'me',
    episodes: [],
    songs: [],
    now: NOW,
    ...change,
  });

describe('news', () => {
  it('puts everything in one line, newest first, and knows what is new', () => {
    const news = read({
      snapshot: { playlists: [playlist()], seenAt: ago(20) },
      episodes: [
        track('e', {
          ref: 'podcast:7/70',
          releasedAt: ago(5),
          artist: { ref: null, name: 'A show' },
          album: { ref: 'podcast:7', title: 'A show' },
        }),
      ],
      songs: [track('s', { releasedAt: ago(26) })],
    });
    expect(news.map(({ note, href, fresh }) => [note, href, fresh])).toEqual([
      ['New from A show', '/podcast/7', true],
      ['New song by Test Artist', '/artist/audius/artist', false],
      ['Bo joined', '/playlist/p1', false],
    ]);
  });

  it('gathers one evening of adding into one line, and leaves out your own', () => {
    const items = [
      item('1', 'bo', 2),
      item('2', 'bo', 3),
      item('3', 'me', 1),
      item('4', 'bo', 40),
      item('5', null, 1),
      item('6', 'gone', 1),
    ];
    const news = read({ snapshot: { playlists: [playlist({ items })], seenAt: null } });
    expect(news.filter(({ kind }) => kind === 'added').map(({ note }) => note)).toEqual([
      'Bo added 2 songs',
      'Bo added a song',
    ]);
  });

  it('forgets old things, and ignores dates that have not come yet', () => {
    const songs = [track('old', { releasedAt: ago(800) }), track('soon', { releasedAt: ago(-5) })];
    expect(read({ songs })).toEqual([]);
  });

  it('says how long ago', () => {
    expect([0, 0.5, 3, 26, 100].map((hours) => howLongAgo(ago(hours), NOW))).toEqual([
      'just now',
      '30 minutes ago',
      '3 hours ago',
      'yesterday',
      '4 days ago',
    ]);
  });
});
