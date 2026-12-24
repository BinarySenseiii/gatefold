export const PROVIDERS = ['audius', 'archive', 'podcast'] as const;
export type ProviderId = (typeof PROVIDERS)[number];

export type Ref = `${ProviderId}:${string}`;

export type Artwork = {
  small: string;
  medium: string;
  large: string;
  mirrors: string[];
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
  downloadable?: boolean;
  notes?: string;
  transcript?: boolean;
};

export type AlbumKind = 'album' | 'live' | 'show';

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
  withheld: number;
  serial?: boolean;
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
  downloadable?: boolean;
};

export type SearchResult = {
  tracks: Track[];
  albums: AlbumSummary[];
  artists: ArtistSummary[];
  unavailable: ProviderId[];
};
