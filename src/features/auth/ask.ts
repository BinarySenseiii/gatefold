import { create } from 'zustand';
import type { LibraryActions } from '../library/library-provider';

/** What someone was trying to do when they needed an account, in words for the dialog. */
const REASONS = {
  track: ['Sign in to like songs', 'We will add this one to your liked songs.'],
  album: ['Sign in to keep albums', 'We will put this one on your shelf.'],
  artist: ['Sign in to follow artists', 'We will add this one to the artists you follow.'],
  playlist: ['Sign in to make playlists', 'You can name yours as soon as you are in.'],
  copy: ['Sign in to keep a copy', 'The copy will be yours to change.'],
  join: ['Sign in to join in', 'You can add to this playlist as soon as you are in.'],
  taste: ['Sign in to pick what you like', 'Your home page will follow your picks.'],
  library: ['Sign in to your library', 'Your likes, albums, artists and playlists are kept there.'],
  change: ['Sign in to save that', 'Changes are kept in your account.'],
  expired: ['You have been signed out', 'That was not saved. Sign in again to carry on.'],
  plain: ['Sign in', 'Like songs, make playlists and keep your history.'],
} as const;

export type Reason = keyof typeof REASONS;
export const wordsFor = (reason: Reason) => {
  const [title, note] = REASONS[reason];
  return { title, note };
};

type Ask = {
  reason: Reason;
  /** Finishes what was started, once signed in and the library has loaded. */
  resume?: (actions: LibraryActions) => void;
};

export const useAsk = create<{ ask: Ask | null }>(() => ({ ask: null }));

/** Opens sign-in over whatever is on screen. The page and the music stay as they are. */
export const askToSignIn = (ask: Ask) => useAsk.setState({ ask });
export const stopAsking = () => useAsk.setState({ ask: null });
