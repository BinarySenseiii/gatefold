import { z } from 'zod';
import { isRef, type Ref } from '@/modules/catalog';
import { DEFAULT_SETTINGS, EQ_BANDS, EQ_LIMIT, type PlaybackSettings } from './settings';

const ref = z.custom<Ref>(isRef);
const band = z.number().min(-EQ_LIMIT).max(EQ_LIMIT);

const settings = z.object({
  volume: z.number().min(0).max(1),
  muted: z.boolean(),
  rate: z.number().min(0.5).max(2),
  speech: z.number().min(0.5).max(3).default(1),
  repeat: z.enum(['off', 'all', 'one']),
  shuffle: z.boolean(),
  crossfade: z.number().min(0).max(12),
  dj: z.boolean().default(false),
  eq: z.array(band).length(EQ_BANDS.length),
  bass: band,
  level: z.boolean(),
  autoplay: z.boolean(),
}) satisfies z.ZodType<PlaybackSettings>;

const session = z.object({
  version: z.literal(1),
  refs: z.array(ref).max(500),
  cursor: z.number().int().min(-1),
  original: z.array(z.number().int().min(0)).nullable(),
  position: z.number().min(0),
  source: z.object({ label: z.string(), key: z.string() }).nullable().default(null),
  settings,
});

export type Session = z.infer<typeof session>;

export interface SessionStore {
  read(): Session | null;
  write(session: Session): void;
}

const KEY = 'gatefold.session';

export const browserSession: SessionStore = {
  read() {
    try {
      const parsed = session.safeParse(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
      return parsed.success ? parsed.data : null;
    } catch {
      return null;
    }
  },
  write(value) {
    try {
      localStorage.setItem(KEY, JSON.stringify(value));
    } catch {}
  },
};

export const initialSettings = (stored: Session | null): PlaybackSettings =>
  stored?.settings ?? DEFAULT_SETTINGS;
