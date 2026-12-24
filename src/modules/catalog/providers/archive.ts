import { CatalogError, getJson, plainText } from '../http';
import { LICENCE_NOT_STATED, licenceForLive, licenceFromUrl } from '../licence';
import type { Provider } from '../provider';
import { makeRef } from '../ref';
import type { Album, AlbumSummary, Artwork, Track } from '../types';

type OneOrMany<T> = T | T[];

type ArchiveDoc = {
  identifier: string;
  title?: OneOrMany<string>;
  creator?: OneOrMany<string>;
  date?: string;
  licenseurl?: string;
  venue?: string;
  coverage?: string;
  collection?: OneOrMany<string>;
};

type ArchiveFile = {
  name: string;
  format?: string;
  original?: string;
  title?: string;
  creator?: string;
  artist?: string;
  track?: string;
  length?: string;
};

type ArchiveItem = {
  metadata?: ArchiveDoc & { description?: OneOrMany<string>; subject?: OneOrMany<string> };
  files?: ArchiveFile[];
  is_dark?: boolean;
};

type SearchResponse = { response?: { docs: ArchiveDoc[] } };

const FIELDS = [
  'identifier',
  'title',
  'creator',
  'date',
  'licenseurl',
  'venue',
  'coverage',
  'collection',
];

const AUDIO_FORMATS = [
  'VBR MP3',
  '320Kbps MP3',
  '256Kbps MP3',
  '192Kbps MP3',
  '160Kbps MP3',
  '128Kbps MP3',
  'MP3',
];

const RELEASES = 'collection:netlabels AND licenseurl:*creativecommons* AND format:"VBR MP3"';
const TAPES = 'collection:etree AND format:"VBR MP3" AND -collection:stream_only';

const first = <T>(value: OneOrMany<T> | undefined): T | undefined =>
  Array.isArray(value) ? value[0] : value;
const many = <T>(value: OneOrMany<T> | undefined): T[] =>
  value === undefined ? [] : Array.isArray(value) ? value : [value];

export function parseLength(value: string | undefined): number {
  if (!value) return 0;
  const parts = value.split(':').map(Number);
  if (parts.some(Number.isNaN)) return 0;
  return Math.round(parts.reduce((total, part) => total * 60 + part, 0));
}

function quote(value: string): string {
  return `"${value.replace(/["\\]/g, ' ').trim()}"`;
}

function words(value: string): string {
  return value
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 8)
    .join(' AND ');
}

const isLive = (doc: ArchiveDoc) => many(doc.collection).includes('etree');

function trackTitle(file: ArchiveFile): string {
  if (file.title?.trim()) return file.title.trim();
  const base = (file.original ?? file.name).split('/').pop() ?? file.name;
  return base
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/_/g, ' ')
    .trim();
}

function trackNumber(file: ArchiveFile): number {
  const parsed = Number.parseInt(file.track ?? '', 10);
  return Number.isNaN(parsed) ? Number.MAX_SAFE_INTEGER : parsed;
}

export function pickAudioFiles(files: ArchiveFile[]): ArchiveFile[] {
  const format = AUDIO_FORMATS.find((name) => files.some((file) => file.format === name));
  if (!format) return [];
  return files
    .filter((file) => file.format === format)
    .sort(
      (a, b) =>
        trackNumber(a) - trackNumber(b) || a.name.localeCompare(b.name, 'en', { numeric: true }),
    );
}

export function createArchive(baseUrl = 'https://archive.org'): Provider {
  function artwork(identifier: string): Artwork {
    const url = `${baseUrl}/services/img/${encodeURIComponent(identifier)}`;
    return { small: url, medium: url, large: url, mirrors: [], readable: false };
  }

  function toSummary(doc: ArchiveDoc): AlbumSummary {
    const live = isLive(doc);
    const creator = first(doc.creator)?.trim() || 'Unknown artist';
    const venue = doc.venue?.trim() || null;
    const rawTitle = first(doc.title)?.trim() || doc.identifier;
    return {
      ref: makeRef('archive', doc.identifier),
      title: live && venue ? venue : rawTitle,
      kind: live ? 'live' : 'album',
      artist: { ref: makeRef('archive', creator), name: creator },
      artwork: artwork(doc.identifier),
      releasedAt: doc.date ?? null,
      trackCount: null,
      venue,
      place: doc.coverage?.trim() || null,
      licence: live
        ? licenceForLive(doc.licenseurl)
        : (licenceFromUrl(doc.licenseurl) ?? LICENCE_NOT_STATED),
      sourceUrl: `https://archive.org/details/${doc.identifier}`,
    };
  }

  async function find(
    query: string,
    limit: number,
    sort = 'downloads desc',
  ): Promise<AlbumSummary[]> {
    const url = new URL(`${baseUrl}/advancedsearch.php`);
    url.searchParams.set('q', query);
    for (const field of FIELDS) url.searchParams.append('fl[]', field);
    url.searchParams.append('sort[]', sort);
    url.searchParams.set('rows', String(limit));
    url.searchParams.set('page', '1');
    url.searchParams.set('output', 'json');
    const result = await getJson<SearchResponse>(url.toString(), { fresh: 900 });
    return (result.response?.docs ?? []).map(toSummary);
  }

  async function item(identifier: string): Promise<Album> {
    const found = await getJson<ArchiveItem>(
      `${baseUrl}/metadata/${encodeURIComponent(identifier)}`,
      {
        fresh: 900,
        timeout: 15000,
      },
    );
    if (!found.metadata || !found.files || found.is_dark) {
      throw new CatalogError('not-found', 'The Internet Archive no longer has this recording.');
    }
    const { metadata } = found;
    const summary = toSummary(metadata);
    const downloadable =
      summary.licence !== LICENCE_NOT_STATED && !many(metadata.collection).includes('stream_only');
    const tracks = pickAudioFiles(found.files).map((file): Track => {
      const performer = file.artist?.trim() || file.creator?.trim() || summary.artist.name;
      return {
        ref: makeRef('archive', `${identifier}/${file.name}`),
        title: trackTitle(file),
        artist: performer === summary.artist.name ? summary.artist : { ref: null, name: performer },
        album: { ref: summary.ref, title: summary.title },
        artwork: summary.artwork,
        duration: parseLength(file.length),
        genre: null,
        mood: null,
        bpm: null,
        key: null,
        plays: null,
        releasedAt: summary.releasedAt,
        licence: summary.licence,
        sourceUrl: summary.sourceUrl,
        streamUrl: `${baseUrl}/download/${encodeURIComponent(identifier)}/${file.name.split('/').map(encodeURIComponent).join('/')}`,
        downloadable,
      };
    });
    return {
      ...summary,
      trackCount: tracks.length,
      tracks,
      withheld: 0,
      notes: plainText(many(metadata.description).join('\n')),
      tags: many(metadata.subject)
        .flatMap((value) => value.split(/[;,]/))
        .map((value) => value.trim())
        .filter((value) => value && value.length < 28)
        .slice(0, 6),
    };
  }

  return {
    id: 'archive',

    async search(query, filters, limit) {
      const terms = words(query);
      if (!terms || filters.genre || filters.mood) return { tracks: [], albums: [], artists: [] };
      const where = `(title:(${terms}) OR creator:(${terms}))`;
      const half = Math.ceil(limit / 2);
      const [releases, tapes] = await Promise.all([
        find(`${RELEASES} AND ${where}`, half),
        find(`${TAPES} AND ${where}`, half),
      ]);
      return { tracks: [], albums: [...releases, ...tapes], artists: [] };
    },

    async category({ subjects = [] }, limit) {
      if (!subjects.length) return { tracks: [], albums: [], artists: [] };
      const where = subjects.map((subject) => `subject:${quote(subject)}`).join(' OR ');
      return { tracks: [], albums: await find(`${RELEASES} AND (${where})`, limit), artists: [] };
    },

    async charts() {
      return [];
    },

    albums: (limit) => find(RELEASES, limit),

    live: (limit) => find(TAPES, limit),

    album: item,

    async artist(name) {
      const [releases, tapes] = await Promise.all([
        find(`${RELEASES} AND creator:${quote(name)}`, 30, 'date desc'),
        find(`${TAPES} AND creator:${quote(name)}`, 40),
      ]);
      const albums = [...releases, ...tapes].filter(
        (album) => album.artist.name.toLowerCase() === name.toLowerCase(),
      );
      const lead = albums[0];
      if (!lead)
        throw new CatalogError(
          'not-found',
          `The Internet Archive has nothing playable by ${name}.`,
        );
      const opener = await item(lead.ref.slice('archive:'.length)).catch(() => null);
      return {
        ref: makeRef('archive', lead.artist.name),
        name: lead.artist.name,
        image: lead.artwork,
        verified: false,
        followers: null,
        banner: null,
        bio: null,
        location: null,
        website: null,
        sourceUrl: `https://archive.org/search?query=${encodeURIComponent(`creator:${quote(name)}`)}`,
        topTracks: opener?.tracks.slice(0, 10) ?? [],
        albums,
        related: [],
      };
    },

    async tracks(ids) {
      const byItem = new Map<string, string[]>();
      for (const id of ids) {
        const slash = id.indexOf('/');
        if (slash < 1) continue;
        const identifier = id.slice(0, slash);
        byItem.set(identifier, [...(byItem.get(identifier) ?? []), id]);
      }
      const albums = await Promise.all(
        [...byItem].map(async ([identifier, wanted]) => {
          const album = await item(identifier).catch((error: unknown) => {
            if (error instanceof CatalogError && error.kind === 'not-found') return null;
            throw error;
          });
          const refs = new Set(wanted.map((id) => makeRef('archive', id)));
          return album?.tracks.filter((track) => refs.has(track.ref)) ?? [];
        }),
      );
      return albums.flat();
    },

    async summaries(albumIds, artistIds) {
      const where = albumIds
        .slice(0, 60)
        .map((id) => `identifier:${quote(id)}`)
        .join(' OR ');
      return {
        albums: where ? await find(where, 60) : [],
        artists: artistIds.map((name) => ({
          ref: makeRef('archive', name),
          name,
          image: null,
          verified: false,
          followers: null,
        })),
      };
    },

    fresh: async () => [],

    async similar(id, limit) {
      const identifier = id.split('/')[0] ?? id;
      const album = await item(identifier);
      return album.tracks.filter((track) => track.ref !== makeRef('archive', id)).slice(0, limit);
    },
  };
}
