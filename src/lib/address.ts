import {
  createLoader,
  parseAsInteger,
  createSerializer,
  parseAsString,
  parseAsStringLiteral,
  type inferParserType,
} from 'nuqs/server';
import { GENRES, MOODS } from '@/modules/catalog';
import { PERIOD_NAMES } from '@/modules/listening/statistics';

const names = (lists: (string[] | undefined)[]) =>
  [...new Set(lists.flatMap((list) => list ?? []))].sort();
export const FILTER_GENRES = names(GENRES.map((genre) => genre.query.genres));
export const FILTER_MOODS = names(MOODS.map((mood) => mood.query.moods));

export const searchAddress = {
  q: parseAsString.withDefault(''),
  sort: parseAsStringLiteral(['relevant', 'popular', 'recent']).withDefault('relevant'),
  genre: parseAsStringLiteral(['', ...FILTER_GENRES]).withDefault(''),
  mood: parseAsStringLiteral(['', ...FILTER_MOODS]).withDefault(''),
  length: parseAsStringLiteral(['any', 'short', 'middle', 'long']).withDefault('any'),
  keep: parseAsStringLiteral(['any', 'download']).withDefault('any'),
};
export type SearchAddress = inferParserType<typeof searchAddress>;

export const libraryAddress = {
  tab: parseAsStringLiteral([
    'songs',
    'albums',
    'artists',
    'playlists',
    'podcasts',
    'history',
  ]).withDefault('songs'),
  order: parseAsStringLiteral(['added', 'title', 'artist']).withDefault('added'),
  view: parseAsStringLiteral(['sleeves', 'spines']).withDefault('sleeves'),
  songs: parseAsStringLiteral(['wings', 'list']).withDefault('wings'),
  filter: parseAsString.withDefault(''),
};
export type LibraryAddress = inferParserType<typeof libraryAddress>;

export const describeAddress = {
  q: parseAsString.withDefault(''),
  take: parseAsInteger.withDefault(0),
};

export const listeningAddress = {
  period: parseAsStringLiteral(PERIOD_NAMES).withDefault('month'),
};

const signInAddress = {
  next: parseAsString,
  problem: parseAsStringLiteral(['link', 'google']),
  why: parseAsStringLiteral(['taste']),
};

const inviteAddress = { key: parseAsString };

export const loadSignIn = createLoader(signInAddress);
export const loadInvite = createLoader(inviteAddress);

const search = createSerializer(searchAddress);
const library = createSerializer(libraryAddress);
const signIn = createSerializer(signInAddress);
const invite = createSerializer(inviteAddress);

export const toSearch = (address: Partial<SearchAddress>) => search('/search', address);
export const toLibrary = (address: Partial<LibraryAddress>) => library('/library', address);
export const toSignIn = (address: Partial<inferParserType<typeof signInAddress>>) =>
  signIn('/sign-in', address);
export const toSignUp = (address: { next?: string }) => signIn('/sign-up', address);
export const toInvite = (id: string, key: string) => invite(`/playlist/${id}/join`, { key });
