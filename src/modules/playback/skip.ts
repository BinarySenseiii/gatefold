import { isPodcast, type Track } from '@/modules/catalog';

const MUSIC = { back: 10, forward: 10 };
const SPEECH = { back: 15, forward: 30 };

export const skipOf = (track: Track | null) => (track && isPodcast(track.ref) ? SPEECH : MUSIC);
