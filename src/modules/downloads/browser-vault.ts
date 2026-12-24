import type { Ref } from '@/modules/catalog';
import type { Download, DownloadSet, Vault } from './types';

const NAME = 'gatefold.downloads';
const STORES = ['downloads', 'sounds', 'sets'];

function connect(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const asked = indexedDB.open(NAME, 1);
    asked.onupgradeneeded = () => {
      asked.result.createObjectStore('downloads', { keyPath: 'ref' });
      asked.result.createObjectStore('sets', { keyPath: 'key' });
      asked.result.createObjectStore('sounds');
    };
    asked.onsuccess = () => {
      asked.result.onversionchange = () => asked.result.close();
      resolve(asked.result);
    };
    asked.onerror = () => reject(asked.error);
    asked.onblocked = () => reject(new Error('Another tab is holding the downloads'));
  });
}

const answer = <T>(request: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

const settled = (work: IDBTransaction) =>
  new Promise<void>((resolve, reject) => {
    work.oncomplete = () => resolve();
    work.onabort = () => reject(work.error);
    work.onerror = () => reject(work.error);
  });

export function browserVault(): Vault {
  let connection: Promise<IDBDatabase> | null = null;
  const db = async () => {
    connection ??= connect();
    try {
      return await connection;
    } catch (error) {
      connection = null;
      throw error;
    }
  };

  async function write(change: (work: IDBTransaction) => void) {
    const work = (await db()).transaction(STORES, 'readwrite');
    const over = settled(work);
    change(work);
    await over;
  }

  return {
    async open() {
      const work = (await db()).transaction(STORES, 'readonly');
      const sounds = work.objectStore('sounds');
      const [downloads, sets, keys, blobs] = await Promise.all([
        answer<Download[]>(work.objectStore('downloads').getAll()),
        answer<DownloadSet[]>(work.objectStore('sets').getAll()),
        answer(sounds.getAllKeys()),
        answer<Blob[]>(sounds.getAll()),
      ]);
      return {
        downloads,
        sets,
        sounds: new Map(keys.map((key, at) => [key as Ref, blobs[at]!])),
      };
    },
    put: (download, sound) =>
      write((work) => {
        work.objectStore('sounds').put(sound, download.ref);
        work.objectStore('downloads').put(download);
      }),
    note: (download) => write((work) => void work.objectStore('downloads').put(download)),
    putSet: (set) => write((work) => void work.objectStore('sets').put(set)),
    remove: (refs, sets) =>
      write((work) => {
        for (const ref of refs) {
          work.objectStore('sounds').delete(ref);
          work.objectStore('downloads').delete(ref);
        }
        const kept = work.objectStore('sets');
        kept.clear();
        for (const set of sets) kept.put(set);
      }),
  };
}
