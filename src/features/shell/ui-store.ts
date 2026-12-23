import { create } from 'zustand';
import type { AlbumSummary, Artwork } from '@/modules/catalog';

type Side = 'queue' | 'notes' | null;

type UiState = {
  command: boolean;
  fullPlayer: boolean;
  side: Side;
  light: Artwork | null;
  picked: Pick<AlbumSummary, 'ref' | 'title' | 'artist' | 'artwork'> | null;
  naming: { refs: string[] } | null;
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
