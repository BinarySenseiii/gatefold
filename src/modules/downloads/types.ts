import type { Ref, Track } from '@/modules/catalog';

export type Download = {
  ref: Ref;
  track: Track;
  size: number;
  at: string;
  alone: boolean;
};

export type DownloadSet = {
  key: string;
  label: string;
  path: string;
  tracks: Track[];
  at: string;
};

export type NewSet = Omit<DownloadSet, 'tracks' | 'at'>;

export type Trouble = 'blocked' | 'full' | 'lost';

export type Going = { track: Track } & (
  | { is: 'waiting' }
  | { is: 'going'; done: number; total: number | null }
  | { is: 'failed'; why: Trouble }
);

export type DownloadsState = {
  status: 'opening' | 'ready' | 'closed';
  downloads: Download[];
  sets: DownloadSet[];
  going: Record<string, Going>;
};

export interface Vault {
  open(): Promise<{ downloads: Download[]; sets: DownloadSet[]; sounds: Map<Ref, Blob> }>;
  put(download: Download, sound: Blob): Promise<void>;
  note(download: Download): Promise<void>;
  putSet(set: DownloadSet): Promise<void>;
  remove(refs: Ref[], sets: DownloadSet[]): Promise<void>;
}
