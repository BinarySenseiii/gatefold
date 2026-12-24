import { getJson, plainText, safeUrl, CatalogError } from '../http';
import { licenceFromAudius } from '../licence';
import type { Provider } from '../provider';
import { makeRef } from '../ref';
import type {
  Album,
  AlbumSummary,
  Artist,
  ArtistSummary,
  Artwork,
  SearchFilters,
  Track,
} from '../types';

type Images = Partial<Record<'150x150' | '480x480' | '1000x1000' | '640x' | '2000x', string>> & {
  mirrors?: string[];
};

type AudiusUser = {
  id: string;
  name: string;
  handle: string;
  bio?: string | null;
  location?: string | null;
  website?: string | null;
  is_verified?: boolean;
  is_deactivated?: boolean;
  follower_count?: number;
  profile_picture?: Images | null;
  cover_photo?: Images | null;
};

type AudiusTrack = {
  id: string;
  title: string;
  user: AudiusUser;
  duration: number;
  genre?: string | null;
  mood?: string | null;
  bpm?: number | null;
  musical_key?: string | null;
  play_count?: number;
  release_date?: string | null;
  license?: string | null;
  permalink: string;
  artwork?: Images | null;
  is_streamable?: boolean;
  is_stream_gated?: boolean;
  is_unlisted?: boolean;
  is_delete?: boolean;
  access?: { stream?: boolean };
};

type AudiusPlaylist = {
  id: string;
  playlist_name: string;
  description?: string | null;
  is_album: boolean;
  is_private?: boolean;
  is_delete?: boolean;
  is_stream_gated?: boolean;
  permalink: string;
  release_date?: string | null;
  track_count?: number;
  artwork?: Images | null;
  user: AudiusUser;
};

type Envelope<T> = { data: T | null };

const SITE = 'https://audius.co';
const APP_NAME = 'gatefold';

function toArtwork(images: Images | null | undefined): Artwork | null {
  const small = images?.['150x150'];
  const medium = images?.['480x480'];
  const large = images?.['1000x1000'];
  const any = medium ?? large ?? small;
  if (!any) return null;
  return {
    small: small ?? any,
    medium: any,
    large: large ?? any,
    mirrors: images?.mirrors ?? [],
    readable: true,
  };
}

function streamable(track: AudiusTrack): boolean {
  return (
    track.access?.stream !== false &&
    !track.is_stream_gated &&
    !track.is_unlisted &&
    !track.is_delete &&
    track.is_streamable !== false &&
    track.duration > 0
  );
}

function byline(user: AudiusUser) {
  return { ref: makeRef('audius', user.id), name: user.name.trim() || user.handle };
}

function toArtistSummary(user: AudiusUser): ArtistSummary {
  return {
    ref: makeRef('audius', user.id),
    name: user.name.trim() || user.handle,
    image: toArtwork(user.profile_picture),
    verified: Boolean(user.is_verified),
    followers: user.follower_count ?? null,
  };
}

function toAlbumSummary(playlist: AudiusPlaylist): AlbumSummary {
  return {
    ref: makeRef('audius', playlist.id),
    title: playlist.playlist_name.trim(),
    kind: 'album',
    artist: byline(playlist.user),
    artwork: toArtwork(playlist.artwork),
    releasedAt: playlist.release_date ?? null,
    trackCount: playlist.track_count ?? null,
    venue: null,
    place: null,
    licence: licenceFromAudius(null),
    sourceUrl: SITE + playlist.permalink,
  };
}

export function createAudius(baseUrl = 'https://api.audius.co/v1'): Provider {
  async function get<T>(path: string, params: [string, string | number][] = []): Promise<T> {
    const url = new URL(baseUrl + path);
    for (const [key, value] of params) url.searchParams.append(key, String(value));
    url.searchParams.append('app_name', APP_NAME);
    const { data } = await getJson<Envelope<T>>(url.toString());
    if (data === null || data === undefined)
      throw new CatalogError('not-found', `Audius has nothing at ${path}`);
    return data;
  }

  function toTrack(track: AudiusTrack, album: Track['album'] = null): Track {
    return {
      ref: makeRef('audius', track.id),
      title: track.title.trim(),
      artist: byline(track.user),
      album,
      artwork: toArtwork(track.artwork),
      duration: track.duration,
      genre: track.genre || null,
      mood: track.mood || null,
      bpm: track.bpm ? Math.round(track.bpm) : null,
      key: track.musical_key || null,
      plays: track.play_count ?? null,
      releasedAt: track.release_date ?? null,
      licence: licenceFromAudius(track.license),
      sourceUrl: SITE + track.permalink,
      streamUrl: `${baseUrl}/tracks/${encodeURIComponent(track.id)}/stream?app_name=${APP_NAME}`,
    };
  }

  const toTracks = (tracks: AudiusTrack[]) =>
    tracks.filter(streamable).map((track) => toTrack(track));

  const toAlbums = (playlists: AudiusPlaylist[]) =>
    playlists
      .filter((p) => p.is_album && !p.is_private && !p.is_delete && !p.is_stream_gated)
      .map(toAlbumSummary);

  function trackParams(
    {
      genres = [],
      moods = [],
      bpm,
    }: { genres?: string[]; moods?: string[]; bpm?: [number, number] },
    sort: SearchFilters['sort'],
    limit: number,
  ): [string, string | number][] {
    return [
      ...genres.map((value): [string, string] => ['genre', value]),
      ...moods.map((value): [string, string] => ['mood', value]),
      ...(bpm
        ? ([
            ['bpm_min', bpm[0]],
            ['bpm_max', bpm[1]],
          ] as [string, number][])
        : []),
      ...(sort && sort !== 'relevant' ? ([['sort_method', sort]] as [string, string][]) : []),
      ['limit', limit],
    ];
  }

  return {
    id: 'audius',

    async search(query, filters, limit) {
      if (filters.downloadable) return { tracks: [], albums: [], artists: [] };
      const narrowed = Boolean(
        filters.genre || filters.mood || filters.minSeconds || filters.maxSeconds,
      );
      const [tracks, albums, artists] = await Promise.all([
        get<AudiusTrack[]>('/tracks/search', [
          ['query', query],
          ...trackParams(
            {
              genres: filters.genre ? [filters.genre] : [],
              moods: filters.mood ? [filters.mood] : [],
            },
            filters.sort,
            Math.min(limit * 2, 100),
          ),
        ]),
        narrowed
          ? Promise.resolve([])
          : get<AudiusPlaylist[]>('/playlists/search', [
              ['query', query],
              ['type', 'album'],
              ['limit', limit],
            ]),
        narrowed
          ? Promise.resolve([])
          : get<AudiusUser[]>('/users/search', [
              ['query', query],
              ['limit', limit],
            ]),
      ]);
      const { minSeconds = 0, maxSeconds = Infinity } = filters;
      return {
        tracks: toTracks(tracks)
          .filter((track) => track.duration >= minSeconds && track.duration <= maxSeconds)
          .slice(0, limit),
        albums: toAlbums(albums),
        artists: artists.filter((user) => !user.is_deactivated).map(toArtistSummary),
      };
    },

    async category({ genres, moods, bpm }, limit) {
      const wanted = { genres: genres ?? [], moods: moods ?? [], bpm };
      const [popular, recent] = await Promise.all([
        get<AudiusTrack[]>('/tracks/search', trackParams(wanted, 'popular', limit)),
        get<AudiusTrack[]>('/tracks/search', trackParams(wanted, 'recent', Math.ceil(limit / 2))),
      ]);
      const seen = new Set<string>();
      const merged: Track[] = [];
      const queues = [toTracks(popular), toTracks(recent)];
      while (merged.length < limit && queues.some((queue) => queue.length)) {
        for (const [index, queue] of queues.entries()) {
          for (let take = index === 0 ? 3 : 1; take > 0; take--) {
            const track = queue.shift();
            if (track && !seen.has(track.ref)) {
              seen.add(track.ref);
              merged.push(track);
            }
          }
        }
      }
      return { tracks: merged.slice(0, limit), albums: [], artists: [] };
    },

    async fresh(artistIds, limit) {
      const lists = await Promise.all(
        artistIds.slice(0, 30).map((id) =>
          get<AudiusTrack[]>(`/users/${encodeURIComponent(id)}/tracks`, [
            ['sort', 'date'],
            ['limit', 4],
          ]).catch(() => []),
        ),
      );
      return toTracks(lists.flat())
        .filter((track) => track.releasedAt)
        .sort((a, b) => (a.releasedAt! < b.releasedAt! ? 1 : -1))
        .slice(0, limit);
    },

    async charts(limit) {
      return toTracks(
        await get<AudiusTrack[]>('/tracks/trending', [['limit', Math.min(limit + 10, 100)]]),
      ).slice(0, limit);
    },

    async albums(limit) {
      return toAlbums(
        await get<AudiusPlaylist[]>('/playlists/trending', [
          ['type', 'album'],
          ['time', 'month'],
          ['limit', limit],
        ]),
      );
    },

    async live() {
      return [];
    },

    async album(id): Promise<Album> {
      const path = `/playlists/${encodeURIComponent(id)}`;
      const [found, tracks] = await Promise.all([
        get<AudiusPlaylist[] | AudiusPlaylist>(path),
        get<AudiusTrack[]>(`${path}/tracks`),
      ]);
      const playlist = Array.isArray(found) ? found[0] : found;
      if (!playlist || playlist.is_private || playlist.is_delete) {
        throw new CatalogError('not-found', 'This album was removed from Audius.');
      }
      const summary = toAlbumSummary(playlist);
      const playable = tracks.filter(streamable);
      return {
        ...summary,
        artwork: summary.artwork ?? toArtwork(tracks[0]?.artwork),
        trackCount: playable.length,
        tracks: playable.map((track) => toTrack(track, { ref: summary.ref, title: summary.title })),
        withheld: tracks.length - playable.length,
        notes: plainText(playlist.description),
        tags: [
          ...new Set(playable.map((track) => track.genre).filter((g): g is string => Boolean(g))),
        ].slice(0, 5),
      };
    },

    async artist(id): Promise<Artist> {
      const path = `/users/${encodeURIComponent(id)}`;
      const [user, top, albums, related] = await Promise.all([
        get<AudiusUser>(path),
        get<AudiusTrack[]>(`${path}/tracks`, [
          ['sort', 'plays'],
          ['limit', 30],
        ]).catch(() => []),
        get<AudiusPlaylist[]>(`${path}/albums`, [['limit', 40]]).catch(() => []),
        get<AudiusUser[]>(`${path}/related`, [['limit', 10]]).catch(() => []),
      ]);
      if (user.is_deactivated) throw new CatalogError('not-found', 'This artist left Audius.');
      return {
        ...toArtistSummary(user),
        banner: user.cover_photo?.['2000x'] ?? user.cover_photo?.['640x'] ?? null,
        bio: plainText(user.bio, 900),
        location: user.location || null,
        website: safeUrl(user.website),
        sourceUrl: `${SITE}/${user.handle}`,
        topTracks: toTracks(top).slice(0, 20),
        albums: toAlbums(albums),
        related: related.filter((other) => !other.is_deactivated).map(toArtistSummary),
      };
    },

    async tracks(ids) {
      const chunks: string[][] = [];
      for (let at = 0; at < ids.length; at += 50) chunks.push(ids.slice(at, at + 50));
      const pages = await Promise.all(
        chunks.map((chunk) =>
          get<AudiusTrack[]>(
            '/tracks',
            chunk.map((id): [string, string] => ['id', id]),
          ),
        ),
      );
      return toTracks(pages.flat());
    },

    async summaries(albumIds, artistIds) {
      const ids = (values: string[]) =>
        values.slice(0, 100).map((id): [string, string] => ['id', id]);
      const [albums, artists] = await Promise.all([
        albumIds.length ? get<AudiusPlaylist[]>('/playlists', ids(albumIds)) : [],
        artistIds.length ? get<AudiusUser[]>('/users', ids(artistIds)) : [],
      ]);
      return {
        albums: toAlbums(albums),
        artists: artists.filter((user) => !user.is_deactivated).map(toArtistSummary),
      };
    },

    async similar(id, limit) {
      const [seed] = await get<AudiusTrack[]>('/tracks', [['id', id]]);
      if (!seed) return [];
      const genres = seed.genre ? [seed.genre] : [];
      const moods = seed.mood ? [seed.mood] : [];
      const bpm: [number, number] | undefined = seed.bpm
        ? [Math.round(seed.bpm - 14), Math.round(seed.bpm + 14)]
        : undefined;
      const [close, wide] = await Promise.all([
        get<AudiusTrack[]>('/tracks/search', trackParams({ genres, moods, bpm }, 'popular', limit)),
        get<AudiusTrack[]>('/tracks/search', trackParams({ genres }, 'popular', limit)),
      ]);
      const seen = new Set([id]);
      return toTracks([...close, ...wide])
        .filter((track) => {
          const key = track.ref.slice('audius:'.length);
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        })
        .slice(0, limit);
    },
  };
}
