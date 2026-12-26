import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createCatalog } from './catalog';
import { findCategory } from './categories';
import { licenceFromAudius, licenceFromUrl } from './licence';
import { createArchive, parseLength, pickAudioFiles } from './providers/archive';
import { createAudius } from './providers/audius';
import type { Provider } from './provider';
import { parseRef, refPath } from './ref';
import { sourceNames, sourceOf, sourcesThat } from './sources';
import { track } from '@/testing/tracks';
import { PROVIDERS, type AlbumSummary, type ProviderId } from './types';

const user = {
  id: 'O5lQz',
  name: 'Night Bus ',
  handle: 'nightbus',
  is_verified: true,
  follower_count: 12,
};
const song = (id: string, change: object = {}) => ({
  id,
  title: `Song ${id}`,
  user,
  duration: 200,
  genre: 'Jazz',
  mood: null,
  bpm: 74.8,
  license: null,
  permalink: `/nightbus/${id}`,
  artwork: {
    '150x150': 'https://a.test/s.jpg',
    '480x480': 'https://a.test/m.jpg',
    '1000x1000': 'https://a.test/l.jpg',
    mirrors: ['https://b.test'],
  },
  is_streamable: true,
  is_stream_gated: false,
  access: { stream: true },
  ...change,
});

const tape = {
  metadata: {
    identifier: 'band1977-05-08.sbd',
    title: 'Some Band Live at Barton Hall on 1977-05-08',
    creator: 'Some Band',
    date: '1977-05-08',
    venue: 'Barton Hall',
    coverage: 'Ithaca, NY',
    collection: ['SomeBand', 'etree'],
    description: 'Taped from row <b>nine</b>.<br />Set &amp; encore.<script>x</script>',
    subject: 'live concert; soundboard',
  },
  files: [
    { name: 'd1t10.mp3', format: 'VBR MP3', track: '10', length: '06:21', title: 'Closer' },
    {
      name: 'd1t02 & more.mp3',
      format: 'VBR MP3',
      track: '2',
      length: '240.9',
      original: 'd1t02 & more.shn',
    },
    { name: 'd1t02_64kb.mp3', format: '64Kbps MP3', track: '2', length: '240.9' },
    { name: 'cover.jpg', format: 'JPEG' },
  ],
};

let answers: Record<string, unknown>;
let asked: URL[];

beforeEach(() => {
  asked = [];
  answers = {};
  vi.stubGlobal('fetch', async (input: string) => {
    const url = new URL(input);
    asked.push(url);
    const found = Object.keys(answers).find((path) => url.pathname.endsWith(path));
    if (!found) return new Response('{}', { status: 404 });
    const answer = answers[found];
    if (typeof answer === 'number') return new Response('{}', { status: answer });
    return Response.json(answer);
  });
});
afterEach(() => vi.unstubAllGlobals());

const catalog = createCatalog([
  createAudius('https://audius.test/v1'),
  createArchive('https://archive.test'),
]);

describe('Audius', () => {
  it('leaves out everything it is not allowed to stream', async () => {
    answers['/tracks/trending'] = {
      data: [
        song('open'),
        song('sold', { is_stream_gated: true, access: { stream: false } }),
        song('hidden', { is_unlisted: true }),
        song('gone', { is_delete: true }),
      ],
    };
    const tracks = await createAudius('https://audius.test/v1').charts!(10);
    expect(tracks.map((track) => track.ref)).toEqual(['audius:open']);
    expect(tracks[0]).toMatchObject({
      artist: { ref: 'audius:O5lQz', name: 'Night Bus' },
      bpm: 75,
      licence: { label: 'Audius Open Music License' },
      sourceUrl: 'https://audius.co/nightbus/open',
    });
  });

  it('never marks a song as one to keep, because its terms allow streaming only', async () => {
    answers['/tracks/trending'] = { data: [song('a', { is_downloadable: true })] };
    const [track] = await createAudius('https://audius.test/v1').charts!(10);
    expect(track?.downloadable).toBeUndefined();
    asked = [];
    answers['/advancedsearch.php'] = { response: { docs: [] } };
    expect((await catalog.search('night', { downloadable: true })).tracks).toEqual([]);
    expect(asked.every((url) => url.host === 'archive.test')).toBe(true);
  });

  it('asks for several genres and moods in one search', async () => {
    answers['/tracks/search'] = { data: [song('a')] };
    answers['/advancedsearch.php'] = { response: { docs: [] } };
    await catalog.category(findCategory('focus')!);
    const search = asked.find((url) => url.pathname.endsWith('/tracks/search'))!;
    expect(search.searchParams.getAll('genre')).toEqual(['Lo-Fi', 'Ambient']);
    expect(search.searchParams.getAll('mood')).toEqual(['Peaceful', 'Cool']);
    expect(search.searchParams.get('bpm_min')).toBe('60');
  });
});

describe('Internet Archive', () => {
  it('reads a tape: one format, in track order, with plain notes', async () => {
    answers['/metadata/band1977-05-08.sbd'] = tape;
    const album = await catalog.album('archive:band1977-05-08.sbd');
    expect(album).toMatchObject({
      kind: 'live',
      title: 'Barton Hall',
      place: 'Ithaca, NY',
      tags: ['live concert', 'soundboard'],
    });
    expect(album.tracks.map((track) => [track.title, track.duration])).toEqual([
      ['d1t02 & more', 241],
      ['Closer', 381],
    ]);
    expect(album.tracks[0]?.streamUrl).toBe(
      'https://archive.test/download/band1977-05-08.sbd/d1t02%20%26%20more.mp3',
    );
    expect(album.notes).toBe('Taped from row nine.\nSet & encore.x');
  });

  it('allows downloads unless a tape is stream only, or nobody stated a licence', async () => {
    const tapeThat = (change: object) => {
      answers['/metadata/band1977-05-08.sbd'] = {
        ...tape,
        metadata: { ...tape.metadata, ...change },
      };
      return catalog
        .album('archive:band1977-05-08.sbd')
        .then((album) => album.tracks.map((track) => track.downloadable));
    };
    expect(await tapeThat({})).toEqual([true, true]);
    expect(await tapeThat({ collection: ['etree', 'stream_only'] })).toEqual([false, false]);
    expect(await tapeThat({ collection: ['netlabels'] })).toEqual([false, false]);
  });

  it('cannot be tricked by quotes in an artist name', async () => {
    answers['/advancedsearch.php'] = { response: { docs: [] } };
    await expect(catalog.artist('archive:x" OR collection:(secret)')).rejects.toMatchObject({
      kind: 'not-found',
    });
    for (const url of asked)
      expect(url.searchParams.get('q')).toMatch(/creator:"x  OR collection:\(secret\)"$/);
  });

  it('understands both ways the Archive writes a length', () => {
    expect([
      parseLength('01:37'),
      parseLength('1:02:03'),
      parseLength('240.9'),
      parseLength('soon'),
      parseLength(undefined),
    ]).toEqual([97, 3723, 241, 0, 0]);
    expect(pickAudioFiles([{ name: 'a.flac', format: 'Flac' }])).toEqual([]);
  });
});

describe('catalogue', () => {
  it('keeps one provider’s results when the other is down', async () => {
    answers['/tracks/search'] = 503;
    answers['/playlists/search'] = 503;
    answers['/users/search'] = 503;
    answers['/advancedsearch.php'] = {
      response: {
        docs: [
          {
            identifier: 'x',
            title: 'Rain',
            creator: 'Y',
            collection: ['netlabels'],
            licenseurl: 'http://creativecommons.org/licenses/by-nc-sa/4.0/',
          },
        ],
      },
    };
    const result = await catalog.search('rain');
    expect(result.unavailable).toEqual(['audius']);
    expect(result.albums[0]?.licence).toEqual({
      label: 'CC BY-NC-SA 4.0',
      url: 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
    });
  });

  it('returns tracks in the order asked, across providers, without the withdrawn ones', async () => {
    answers['/tracks'] = { data: [song('b'), song('a')] };
    answers['/metadata/band1977-05-08.sbd'] = tape;
    const { tracks } = await catalog.tracks([
      'audius:a',
      'archive:band1977-05-08.sbd/d1t10.mp3',
      'audius:lost',
      'audius:b',
      'nonsense',
    ]);
    expect(tracks.map((track) => track.title)).toEqual(['Song a', 'Closer', 'Song b']);
  });

  it('tells a missing album from an unreachable one', async () => {
    await expect(catalog.album('audius:none')).rejects.toMatchObject({ kind: 'not-found' });
    answers['/playlists/garbled'] = 400;
    await expect(catalog.album('audius:garbled')).rejects.toMatchObject({ kind: 'not-found' });
    answers['/playlists/busy'] = 500;
    answers['/playlists/busy/tracks'] = 500;
    await expect(catalog.album('audius:busy')).rejects.toMatchObject({ kind: 'unavailable' });
  });
});

it('reads licences however they are written', () => {
  expect(licenceFromAudius('Attribution-NonCommercial-ShareAlike CC BY-NC-SA').label).toBe(
    'CC BY-NC-SA 4.0',
  );
  expect(licenceFromAudius('All rights reserved').label).toBe(
    'All rights reserved, streamed through Audius',
  );
  expect(licenceFromUrl('http://creativecommons.org/publicdomain/mark/1.0/')?.label).toBe(
    'Public domain',
  );
  expect(licenceFromUrl('https://example.test')).toBeNull();
});

it('keeps references intact through a link', () => {
  expect(parseRef('archive:a/b: c.mp3')).toEqual({ provider: 'archive', id: 'a/b: c.mp3' });
  expect(parseRef('spotify:1')).toBeNull();
  expect(refPath('album', 'podcast:75075')).toBe('/podcast/75075');
  expect(refPath('album', 'podcast:75075/16795088')).toBe('/podcast/75075');
  expect(refPath('artist', 'archive:A/C & Friends')).toBe('/artist/archive/A%2FC%20%26%20Friends');
});

describe('sources', () => {
  const nothing = { tracks: [], albums: [], artists: [] };
  const album = (id: ProviderId) => ({ ref: `${id}:lp`, title: id }) as unknown as AlbumSummary;
  const provider = (id: ProviderId, change: Partial<Provider> = {}): Provider => ({
    id,
    search: async () => nothing,
    album: async () => Promise.reject(new Error('not asked')),
    tracks: async () => [],
    summaries: async () => nothing,
    ...change,
  });
  const silent = async () => Promise.reject(new Error('silent'));

  it('may offer only some of what a catalogue can do', async () => {
    const plain = createCatalog([provider('audius')]);
    expect(plain.hasShows).toBe(false);
    expect(await plain.shows()).toEqual({ shows: [], unavailable: [] });
    expect(await plain.similar('audius:a')).toEqual([]);
    expect(await plain.transcripts('audius:a')).toEqual([]);
    await expect(plain.artist('audius:a')).rejects.toMatchObject({ kind: 'not-found' });
  });

  it('says when shows are out of reach, and does not call it empty', async () => {
    const catalog = createCatalog([provider('audius'), provider('podcast', { shows: silent })]);
    expect(await catalog.shows()).toEqual({ shows: [], unavailable: ['podcast'] });
  });

  it('asks each source only about what is followed there', async () => {
    const fresh = vi.fn(async (ids: string[]) => ids.map((id) => track(id)));
    const catalog = createCatalog([
      provider('audius', { fresh }),
      provider('podcast', { fresh: silent }),
    ]);
    expect(await catalog.fresh(['audius:a', 'podcast:7'])).toHaveLength(1);
    expect(fresh).toHaveBeenCalledWith(['a'], 24);
    await expect(catalog.fresh(['podcast:7'])).rejects.toMatchObject({ kind: 'unavailable' });
  });

  it('has a place on the front page for the albums of every music source', async () => {
    const { albums, releases } = await createCatalog(
      PROVIDERS.map((id) => provider(id, { albums: async () => [album(id)] })),
    ).front();
    expect([...albums, ...releases].map(({ title }) => title).sort()).toEqual(
      PROVIDERS.filter((id) => id !== 'podcast').sort(),
    );
  });

  it('names them for a sentence', () => {
    expect(sourceNames(['audius', 'archive'])).toBe('Audius and the Internet Archive');
    expect(sourceOf('archive:tape').name).toBe('The Internet Archive');
    expect(sourcesThat((source) => source.takesFilters)).toBe('Audius');
  });
});
