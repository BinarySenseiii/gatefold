import 'server-only';
import { unstable_cache } from 'next/cache';
import type { Category, Track } from '@/modules/catalog';
import { getDb } from '@/db/client';
import { catalog } from '@/modules/catalog/server';
import { tell } from '@/modules/trouble/server';
import { choose, isEmpty, READINGS_A_DAY, understand, type Told } from './index';
import { askModel, serviceFrom } from './model';
import { readingsInDatabase, readingsInMemory, type Asker } from './readings';

const service = serviceFrom(process.env);
const DAY = 86_400;
const inMemory = readingsInMemory(READINGS_A_DAY);

class ShareUsed extends Error {}

function readings() {
  const db = getDb();
  return db ? readingsInDatabase(db, READINGS_A_DAY) : inMemory;
}

async function readWish(said: string, asker: Asker | null): Promise<Pick<Told, 'wish' | 'by'>> {
  let by: Told['by'] = 'words';
  if (asker && service) {
    const ask = async () => {
      if (!(await readings().take(asker))) throw new ShareUsed();
      return askModel(said, service);
    };
    try {
      const kept = unstable_cache(ask, ['describe', said.toLowerCase()], { revalidate: DAY });
      const wish = await kept();
      if (!isEmpty(wish)) return { wish, by: 'model' };
    } catch (error) {
      if (error instanceof ShareUsed) by = 'words-for-today';
      else tell(error, 'reading a wish');
    }
  }
  return { wish: understand(said), by };
}

const PAGE = 60;
const ENOUGH = 40;

async function gather({ styles, feelings, tempo, words }: Told['wish']): Promise<Track[]> {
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

export async function describe(said: string, take: number, asker: Asker | null): Promise<Told> {
  const { wish, by } = await readWish(said, asker);
  if (isEmpty(wish)) return { wish, by, tracks: [] };
  return { wish, by, tracks: choose(wish, await gather(wish), take) };
}
