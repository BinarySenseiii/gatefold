import { createHash } from 'node:crypto';
import { CatalogError, getJson, plainText, safeUrl } from '../http';
import type { Provider } from '../provider';
import { makeRef } from '../ref';
import type { Topic } from '../topics';
import type { Album, AlbumSummary, Artwork, Track } from '../types';

type Feed = {
  id: number;
  title?: string | null;
  author?: string | null;
  ownerName?: string | null;
  description?: string | null;
  link?: string | null;
  image?: string | null;
  artwork?: string | null;
  episodeCount?: number | null;
  itunesType?: string | null;
  categories?: Record<string, string> | null;
  dead?: number;
};

type Item = {
  id: number;
  feedId: number;
  title?: string | null;
  link?: string | null;
  description?: string | null;
  datePublished?: number | null;
  enclosureUrl?: string | null;
  enclosureType?: string | null;
  duration?: number | null;
  image?: string | null;
  feedImage?: string | null;
  feedTitle?: string | null;
  transcriptUrl?: string | null;
  transcripts?: { url?: string; type?: string }[] | null;
};

export type Keep = <T>(key: string, seconds: number, read: () => Promise<T>) => Promise<T>;

type Options = {
  key: string | undefined;
  secret: string | undefined;
  base?: string;
  keep?: Keep;
  now?: () => number;
};

export interface Podcasts extends Provider {
  readonly ready: boolean;
  trending(topic?: Topic, limit?: number): Promise<AlbumSummary[]>;
  newest(showIds: string[], limit?: number): Promise<Track[]>;
  transcripts(episodeId: string): Promise<{ url: string; type: string }[]>;
}

export const EPISODES_READ = 150;
const FRESH = 300;
const AT_ONCE = 8;
const MONTH = 30 * 86_400;
const NUMBER = /^\d{1,12}$/;
const OWNED = { label: 'Owned by the people who make it', url: null };

const secure = (value: string | null | undefined) =>
  safeUrl(value)?.replace(/^http:(?!\/\/127\.0\.0\.1)/, 'https:') ?? null;

function artworkOf(...addresses: (string | null | undefined)[]): Artwork | null {
  const url = addresses.map(secure).find(Boolean);
  return url ? { small: url, medium: url, large: url, mirrors: [], readable: false } : null;
}

const nameOf = (feed: Feed) =>
  plainText(feed.author, 120) ?? plainText(feed.ownerName, 120) ?? 'Podcast';
const titleOf = (value: string | null | undefined, otherwise: string) =>
  plainText(value, 300)?.replace(/\s+/g, ' ') ?? otherwise;
const pageOf = (feedId: number) => `https://podcastindex.org/podcast/${feedId}`;

function toShow(feed: Feed): AlbumSummary {
  return {
    ref: makeRef('podcast', String(feed.id)),
    title: titleOf(feed.title, 'Untitled show'),
    kind: 'show',
    artist: { ref: null, name: nameOf(feed) },
    artwork: artworkOf(feed.artwork, feed.image),
    releasedAt: null,
    trackCount: feed.episodeCount ?? null,
    venue: null,
    place: null,
    licence: OWNED,
    sourceUrl: secure(feed.link) ?? pageOf(feed.id),
  };
}

const written = ({ transcripts, transcriptUrl }: Item) =>
  [...(transcripts ?? []), ...(transcriptUrl ? [{ url: transcriptUrl, type: '' }] : [])].flatMap(
    ({ url, type = '' }) => {
      const address = secure(url);
      return address ? [{ url: address, type }] : [];
    },
  );

function toEpisode(item: Item, show?: Pick<AlbumSummary, 'title' | 'artwork'>): Track | null {
  const streamUrl = secure(item.enclosureUrl);
  if (!streamUrl || (item.enclosureType && !item.enclosureType.startsWith('audio/'))) return null;
  const title = show?.title ?? titleOf(item.feedTitle, 'Podcast');
  return {
    ref: makeRef('podcast', `${item.feedId}/${item.id}`),
    title: titleOf(item.title, 'Untitled episode'),
    artist: { ref: null, name: title },
    album: { ref: makeRef('podcast', String(item.feedId)), title },
    artwork: artworkOf(item.image, item.feedImage) ?? show?.artwork ?? null,
    duration: Math.max(0, item.duration ?? 0),
    genre: null,
    mood: null,
    bpm: null,
    key: null,
    plays: null,
    releasedAt: item.datePublished ? new Date(item.datePublished * 1000).toISOString() : null,
    licence: OWNED,
    sourceUrl: secure(item.link) ?? pageOf(item.feedId),
    streamUrl,
    downloadable: true,
    notes: plainText(item.description, 900) ?? undefined,
    ...(written(item).length > 0 && { transcript: true }),
  };
}

async function eachOf<T, R>(items: T[], work: (item: T) => Promise<R>): Promise<R[]> {
  const done: R[] = [];
  for (let at = 0; at < items.length; at += AT_ONCE)
    done.push(...(await Promise.all(items.slice(at, at + AT_ONCE).map(work))));
  return done;
}

const orNull = (error: unknown) => {
  if (error instanceof CatalogError && error.kind === 'not-found') return null;
  throw error;
};

export function createPodcastIndex({
  key,
  secret,
  base = 'https://api.podcastindex.org/api/1.0',
  keep = (_key, _seconds, read) => read(),
  now = Date.now,
}: Options): Podcasts {
  const ready = Boolean(key && secret);

  function signed(): Record<string, string> {
    const date = String(Math.floor(now() / 1000));
    return {
      'User-Agent': 'Gatefold/1.0',
      'X-Auth-Date': date,
      'X-Auth-Key': key!,
      Authorization: createHash('sha1').update(`${key}${secret}${date}`).digest('hex'),
    };
  }

  async function ask<T>(path: string, params: Record<string, string | number>): Promise<T> {
    if (!ready) throw new CatalogError('unavailable', 'Podcast Index has no key here');
    const search = new URLSearchParams(
      Object.entries(params).map(([name, value]) => [name, String(value)]),
    );
    return getJson<T>(`${base}/${path}?${search}`, { fresh: 0, headers: signed });
  }

  const numbered = (id: string) => {
    if (!NUMBER.test(id)) throw new CatalogError('not-found', `Nothing at ${id}`);
    return id;
  };

  const feed = async (id: string) =>
    keep(`feed:${numbered(id)}`, FRESH, async () => {
      const answer = await ask<{ feed?: Feed | [] }>('podcasts/byfeedid', { id });
      if (!answer.feed || Array.isArray(answer.feed) || !answer.feed.id)
        throw new CatalogError('not-found', `No show ${id}`);
      return answer.feed;
    });

  const episodes = async (id: string) =>
    keep(`episodes:${numbered(id)}`, FRESH, async () => {
      const [show, answer] = await Promise.all([
        feed(id).then(toShow),
        ask<{ items?: Item[] }>('episodes/byfeedid', { id, max: EPISODES_READ }),
      ]);
      return (answer.items ?? [])
        .map((item) => toEpisode(item, show))
        .filter((one) => one !== null);
    });

  const episode = async (id: string) =>
    keep(`episode:${numbered(id)}`, FRESH, async () => {
      const answer = await ask<{ episode?: Item | [] }>('episodes/byid', { id });
      return answer.episode && !Array.isArray(answer.episode) ? toEpisode(answer.episode) : null;
    });

  const shows = async (ids: string[]) =>
    (await eachOf(ids, (id) => feed(id).then(toShow, orNull))).filter((show) => show !== null);

  const nothing = async () => [];

  return {
    id: 'podcast',
    ready,

    async search(query, filters, limit) {
      const narrowed = filters.genre || filters.mood || filters.minSeconds || filters.maxSeconds;
      if (!ready || narrowed) return { tracks: [], albums: [], artists: [] };
      const albums = await keep(`search:${limit}:${query.toLowerCase()}`, FRESH, async () => {
        const { feeds = [] } = await ask<{ feeds?: Feed[] }>('search/byterm', {
          q: query,
          max: Math.min(limit, 12),
        });
        return feeds.filter((one) => !one.dead).map(toShow);
      });
      return { tracks: [], albums, artists: [] };
    },

    category: async () => ({ tracks: [], albums: [], artists: [] }),
    charts: nothing,
    albums: nothing,
    live: nothing,
    similar: nothing,
    fresh: nothing,

    async album(id): Promise<Album> {
      const [found, tracks] = await Promise.all([feed(id), episodes(id)]);
      return {
        ...toShow(found),
        tracks,
        notes: plainText(found.description),
        tags: Object.values(found.categories ?? {}),
        withheld: 0,
        serial: found.itunesType === 'serial',
      };
    },

    async artist() {
      throw new CatalogError('not-found', 'Podcasts have shows, not artists');
    },

    async tracks(ids) {
      const wanted = ids
        .map((id) => id.split('/'))
        .filter(([show = '', one = '']) => NUMBER.test(show) && NUMBER.test(one));
      const lists = await eachOf([...new Set(wanted.map(([show]) => show!))], (show) =>
        episodes(show).catch(orNull),
      );
      const found = new Map(lists.flatMap((list) => list ?? []).map((one) => [one.ref, one]));
      const older = wanted.filter(
        ([show, one]) => !found.has(makeRef('podcast', `${show}/${one}`)),
      );
      for (const one of await eachOf(older, ([, id]) => episode(id!).catch(orNull)))
        if (one) found.set(one.ref, one);
      return ids.map((id) => found.get(makeRef('podcast', id))).filter((one) => one !== undefined);
    },

    summaries: async (albumIds) => ({ albums: await shows(albumIds), artists: [] }),

    trending: (topic, limit = 28) =>
      keep(`trending:${topic?.slug ?? ''}:${limit}`, FRESH * 6, async () => {
        const { feeds = [] } = await ask<{ feeds?: Feed[] }>('podcasts/trending', {
          max: limit,
          lang: 'en',
          ...(topic && { cat: topic.categories.join(',') }),
        });
        return feeds.map(toShow);
      }),

    transcripts: (episodeId) => {
      const id = numbered(episodeId.split('/')[1] ?? '');
      return keep(`transcripts:${id}`, FRESH, async () => {
        const answer = await ask<{ episode?: Item | [] }>('episodes/byid', { id });
        return answer.episode && !Array.isArray(answer.episode) ? written(answer.episode) : [];
      });
    },

    async newest(showIds, limit = 24) {
      const ids = showIds.filter((id) => NUMBER.test(id)).slice(0, 200);
      if (!ids.length) return [];
      const since = Math.floor(now() / 1000) - MONTH;
      const known = new Map((await shows(ids)).map((show) => [show.ref, show]));
      return keep(`newest:${[...ids].sort().join()}:${limit}`, FRESH, async () => {
        const { items = [] } = await ask<{ items?: Item[] }>('episodes/byfeedid', {
          id: ids.join(),
          max: limit * 3,
          since,
        });
        return items
          .sort((a, b) => (b.datePublished ?? 0) - (a.datePublished ?? 0))
          .map((item) => toEpisode(item, known.get(makeRef('podcast', String(item.feedId)))))
          .filter((one) => one !== null)
          .slice(0, limit);
      });
    },
  };
}
