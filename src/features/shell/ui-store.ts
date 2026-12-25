import { create } from 'zustand';
import type { AlbumSummary } from '@/modules/catalog';

export type Side = 'queue' | 'words' | 'notes';

type UiState = {
  command: boolean;
  fullPlayer: boolean;
  side: Side | null;
  picked: Pick<AlbumSummary, 'ref' | 'title' | 'artist' | 'artwork'> | null;
  naming: { refs: string[] } | null;
  smart: { id?: string } | null;
};

export const useUi = create<UiState>(() => ({
  command: false,
  fullPlayer: false,
  side: null,
  picked: null,
  naming: null,
  smart: null,
}));

export const setUi = useUi.setState;

export const turnTo = (side: Side) =>
  setUi((state) => {
    const beside = document.querySelector('[data-player]')?.checkVisibility() ?? false;
    const again = state.side === side && (state.fullPlayer || beside);
    return { side: again ? null : side, fullPlayer: state.fullPlayer || !beside };
  });
