import { createHash } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPodcastIndex } from './providers/podcast-index';
import { TOPICS } from './topics';

const NOW = Date.parse('2026-12-23T12:00:00Z');
const feed = (id: number, change: object = {}) => ({
  id,
  title: `Show ${id} &amp; friends`,
  author: 'Ann Host',
  description: '<p>Talk.</p>',
  image: 'http://cdn.test/a.jpg',
  artwork: '',
  link: 'https://show.test',
  episodeCount: 40,
  categories: { '1': 'Technology' },
  ...change,
});
const item = (id: number, feedId = 7, change: object = {}) => ({
  id,
  feedId,
  title: `Episode ${id}`,
  description: 'About <b>this</b>.',
  datePublished: 1_766_000_000 + id,
  enclosureUrl: `http://cdn.test/${id}.mp3`,
  enclosureType: 'audio/mpeg',
  duration: 1800,
  image: '',
  ...change,
});

let answers: Record<string, (params: URLSearchParams) => unknown>;
let asked: { path: string; params: URLSearchParams; headers: Record<string, string> }[];

beforeEach(() => {
  asked = [];
  answers = {
    'podcasts/byfeedid': (params) => ({ feed: feed(Number(params.get('id'))) }),
    'episodes/byfeedid': () => ({ items: [item(1), item(2)] }),
    'episodes/byid': (params) => ({
      episode: item(Number(params.get('id')), 7, { feedTitle: 'Show 7' }),
    }),
  };
  vi.stubGlobal('fetch', async (input: string, init: RequestInit) => {
    const url = new URL(input);
    const path = url.pathname.split('/1.0/')[1]!;
    asked.push({ path, params: url.searchParams, headers: init.headers as Record<string, string> });
    const answer = answers[path]?.(url.searchParams);
    return answer ? Response.json(answer) : new Response('{}', { status: 400 });
  });
  return () => vi.unstubAllGlobals();
});

const open = (change = {}) =>
  createPodcastIndex({ key: 'KEY', secret: 'SE$CRET', now: () => NOW, ...change });

describe('podcast index', () => {
  it('signs each request, and never sends the secret', async () => {
    await open().album('7');
    const [{ headers }] = asked as [(typeof asked)[number]];
    const date = String(NOW / 1000);
    expect(headers['X-Auth-Key']).toBe('KEY');
    expect(headers['X-Auth-Date']).toBe(date);
    expect(headers.Authorization).toBe(
      createHash('sha1').update(`KEYSE$CRET${date}`).digest('hex'),
    );
    expect(JSON.stringify(asked)).not.toContain('SE$CRET');
  });

  it('reads a show and its episodes, over secure addresses', async () => {
    answers['episodes/byfeedid'] = () => ({
      items: [
        item(1),
        item(2, 7, { enclosureType: 'video/mp4' }),
        item(3, 7, { enclosureUrl: '' }),
      ],
    });
    const show = await open().album('7');
    expect(show).toMatchObject({
      ref: 'podcast:7',
      kind: 'show',
      title: 'Show 7 & friends',
      artist: { ref: null, name: 'Ann Host' },
      artwork: { medium: 'https://cdn.test/a.jpg' },
      notes: 'Talk.',
      tags: ['Technology'],
      trackCount: 40,
    });
    expect(show.tracks).toHaveLength(1);
    expect(show.tracks[0]).toMatchObject({
      ref: 'podcast:7/1',
      artist: { ref: null, name: 'Show 7 & friends' },
      album: { ref: 'podcast:7' },
      artwork: { medium: 'https://cdn.test/a.jpg' },
      streamUrl: 'https://cdn.test/1.mp3',
      notes: 'About this.',
    });
  });

  it('finds many episodes with one question for each show', async () => {
    const found = await open().tracks(['7/1', '7/2', '7/99', 'junk', '7/x']);
    expect(found.map(({ ref }) => ref)).toEqual(['podcast:7/1', 'podcast:7/2', 'podcast:7/99']);
    expect(asked.filter(({ path }) => path === 'episodes/byfeedid')).toHaveLength(1);
    expect(asked.filter(({ path }) => path === 'episodes/byid')).toHaveLength(1);
  });

  it('tells a show that is gone from an index that is not answering', async () => {
    answers['podcasts/byfeedid'] = () => ({ feed: [] });
    expect((await open().summaries(['7'], [])).albums).toEqual([]);
    vi.stubGlobal('fetch', async () => new Response('no', { status: 401 }));
    await expect(open().summaries(['7'], [])).rejects.toMatchObject({ kind: 'unavailable' });
  });

  it('is quiet without a key, but never says that saved episodes are gone', async () => {
    const closed = open({ secret: undefined });
    expect(closed.shows).toBeUndefined();
    expect(await closed.search('anything', {}, 10)).toEqual({
      tracks: [],
      albums: [],
      artists: [],
    });
    await expect(closed.tracks(['7/1'])).rejects.toMatchObject({ kind: 'unavailable' });
    expect(asked).toEqual([]);
  });

  it('stays out of searches narrowed to a kind of music', async () => {
    answers['search/byterm'] = () => ({ feeds: [feed(7), feed(8, { dead: 1 })] });
    expect((await open().search('jazz', { genre: 'Jazz' }, 10)).albums).toEqual([]);
    expect((await open().search('jazz', {}, 10)).albums.map(({ ref }) => ref)).toEqual([
      'podcast:7',
    ]);
  });

  it('puts the newest episodes of several shows in one line', async () => {
    answers['episodes/byfeedid'] = () => ({ items: [item(1, 7), item(5, 8), item(3, 7)] });
    const found = await open().fresh!(['7', '8', 'junk'], 24);
    expect(found.map(({ title, artist }) => [title, artist.name])).toEqual([
      ['Episode 5', 'Show 8 & friends'],
      ['Episode 3', 'Show 7 & friends'],
      ['Episode 1', 'Show 7 & friends'],
    ]);
    expect(asked.at(-1)?.params.get('id')).toBe('7,8');
  });

  it('asks for what is trending in a topic', async () => {
    answers['podcasts/trending'] = () => ({ feeds: [feed(7)] });
    expect(await open().shows!(TOPICS[3]!, 28)).toHaveLength(1);
    expect(asked[0]?.params.get('cat')).toBe('Society,Culture');
  });
});
