import 'server-only';
import { unstable_cache } from 'next/cache';
import type { Category, Track } from '@/modules/catalog';
import { catalog } from '@/modules/catalog/server';
import { choose, isEmpty, understand, type Wish } from './index';
import { askModel, serviceFrom } from './model';

export type Told = { wish: Wish; tracks: Track[]; by: 'words' | 'model' };

const service = serviceFrom(process.env);
const DAY = 86_400;

async function readWish(said: string, trusted: boolean): Promise<Pick<Told, 'wish' | 'by'>> {
  if (trusted && service) {
    try {
      const wish = await unstable_cache(
        () => askModel(said, service),
        ['describe', said.toLowerCase()],
        {
          revalidate: DAY,
        },
      )();
      if (!isEmpty(wish)) return { wish, by: 'model' };
    } catch (error) {
      console.error('Describe fell back to its own words:', (error as Error).message);
    }
  }
  return { wish: understand(said), by: 'words' };
}

const PAGE = 60;
const ENOUGH = 40;

async function gather({ styles, feelings, tempo, words }: Wish): Promise<Track[]> {
  const like = (query: Category['query']) =>
    catalog
      .category({ slug: '', name: '', kind: 'mood', line: '', query }, PAGE)
      .then(({ tracks }) => tracks);
  const bpm = tempo ? { bpm: tempo } : {};
  const genres = styles.length ? { genres: styles } : {};
  const moods = feelings.length ? { moods: feelings } : {};
  const named = words
    ? catalog.search(words, {}, 24).then(({ tracks }) => tracks)
    : Promise.resolve([]);
  const close =
    styles.length || feelings.length || tempo ? like({ ...genres, ...moods, ...bpm }) : null;
  const first = (await Promise.all([named, close ?? []])).flat();
  if (first.length >= ENOUGH || !close) return first;
  const wider = [
    ...(styles.length ? [like({ ...genres, ...bpm })] : []),
    ...(feelings.length ? [like({ ...moods, ...bpm })] : []),
  ];
  const more = await Promise.allSettled(wider);
  return [...first, ...more.flatMap((one) => (one.status === 'fulfilled' ? one.value : []))];
}

export const aiHost = service && new URL(service.url).hostname;

export async function describe(said: string, take: number, trusted: boolean): Promise<Told> {
  const { wish, by } = await readWish(said, trusted);
  if (isEmpty(wish)) return { wish, by, tracks: [] };
  return { wish, by, tracks: choose(wish, await gather(wish), take) };
}
