import { create } from 'zustand';
import type { AlbumSummary, Artwork } from '@/modules/catalog';

type Side = 'queue' | 'notes' | null;

type UiState = {
  command: boolean;
  fullPlayer: boolean;
  side: Side;
  /** Artwork a page wants the room lit by, ahead of whatever is playing. */
  light: Artwork | null;
  /** The sleeve just picked up, so the album page can show it before it loads. */
  picked: Pick<AlbumSummary, 'ref' | 'title' | 'artist' | 'artwork'> | null;
  /** Tracks waiting for a playlist name. */
  naming: { refs: string[] } | null;
  /** The smart playlist being made, or changed when it has an id. */
  smart: { id?: string } | null;
};

export const useUi = create<UiState>(() => ({
  command: false,
  fullPlayer: false,
  side: null,
  light: null,
  picked: null,
  naming: null,
  smart: null,
}));

export const setUi = useUi.setState;
export const toggleSide = (side: Exclude<Side, null>) =>
  setUi((state) => ({ side: state.side === side ? null : side }));
