import { create } from 'zustand';
import type { Edits, SignInReason } from '@/modules/library';

const REASONS = {
  track: ['Sign in to like songs', 'We will add this one to your liked songs.'],
  album: ['Sign in to keep albums', 'We will put this one on your shelf.'],
  artist: ['Sign in to follow artists', 'We will add this one to the artists you follow.'],
  show: ['Sign in to follow shows', 'New episodes will be waiting for you.'],
  episode: ['Sign in to save episodes', 'We will keep this one in your library.'],
  playlist: ['Sign in to make playlists', 'You can name yours as soon as you are in.'],
  copy: ['Sign in to keep a copy', 'The copy will be yours to change.'],
  join: ['Sign in to join in', 'You can add to this playlist as soon as you are in.'],
  taste: ['Sign in to pick what you like', 'Your home page will follow your picks.'],
  library: ['Sign in to your library', 'Your likes, albums, artists and playlists are kept there.'],
  listening: ['Sign in to see your listening', 'It is worked out from what you play.'],
  room: ['Sign in to open a room', 'Your friends can listen without an account.'],
  change: ['Sign in to save that', 'Changes are kept in your account.'],
  expired: ['You have been signed out', 'That was not saved. Sign in again to carry on.'],
  plain: ['Sign in', 'Like songs, make playlists and keep your history.'],
} as const satisfies Record<
  SignInReason | 'library' | 'listening' | 'room' | 'plain',
  readonly [string, string]
>;

export type Reason = keyof typeof REASONS;
export const wordsFor = (reason: Reason) => {
  const [title, note] = REASONS[reason];
  return { title, note };
};

type Ask = {
  reason: Reason;
  resume?: (edits: Edits) => void;
};

export const useAsk = create<{ ask: Ask | null }>(() => ({ ask: null }));

export const askToSignIn = (ask: Ask) => useAsk.setState({ ask });
export const stopAsking = () => useAsk.setState({ ask: null });
