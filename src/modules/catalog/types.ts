export const PROVIDERS = ['audius', 'archive'] as const;
export type ProviderId = (typeof PROVIDERS)[number];

/** `provider:id`. The only thing the app ever stores about a piece of music. */
export type Ref = `${ProviderId}:${string}`;

export type Artwork = {
  small: string;
  medium: string;
  large: string;
  /** Other hosts holding the same file, tried in order when one is down. */
  mirrors: string[];
  /** True when the host allows cross-origin pixel access (needed for WebGL). */
  readable: boolean;
};

export type Licence = { label: string; url: string | null };

export type Track = {
  ref: Ref;
  title: string;
  artist: { ref: Ref | null; name: string };
  album: { ref: Ref; title: string } | null;
  artwork: Artwork | null;
  duration: number;
  genre: string | null;
  mood: string | null;
  bpm: number | null;
  key: string | null;
  plays: number | null;
  releasedAt: string | null;
  licence: Licence;
  sourceUrl: string;
  streamUrl: string;
};

export type AlbumKind = 'album' | 'live';

export type AlbumSummary = {
  ref: Ref;
  title: string;
  kind: AlbumKind;
  artist: { ref: Ref | null; name: string };
  artwork: Artwork | null;
  releasedAt: string | null;
  trackCount: number | null;
  venue: string | null;
  place: string | null;
  licence: Licence;
  sourceUrl: string;
};

export type Album = AlbumSummary & {
  tracks: Track[];
  notes: string | null;
  tags: string[];
  /** Tracks the artist sells or restricts, which we cannot stream. */
  withheld: number;
};

export type ArtistSummary = {
  ref: Ref;
  name: string;
  image: Artwork | null;
  verified: boolean;
  followers: number | null;
};

export type Artist = ArtistSummary & {
  banner: string | null;
  bio: string | null;
  location: string | null;
  website: string | null;
  sourceUrl: string;
  topTracks: Track[];
  albums: AlbumSummary[];
  related: ArtistSummary[];
};

export type SearchFilters = {
  genre?: string;
  mood?: string;
  sort?: 'relevant' | 'popular' | 'recent';
  minSeconds?: number;
  maxSeconds?: number;
};

export type SearchResult = {
  tracks: Track[];
  albums: AlbumSummary[];
  artists: ArtistSummary[];
  /** Providers that failed to answer. Results from the others still stand. */
  unavailable: ProviderId[];
};
