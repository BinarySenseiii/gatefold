import type { PrismaClient } from '@/db/generated/client';
import { ensureProfile } from '@/modules/library/server';

export type Asker = { id: string; name: string };

export interface Readings {
  take(asker: Asker, now?: Date): Promise<boolean>;
}

const dayOf = (now: Date) => now.toISOString().slice(0, 10);

export function readingsInMemory(most: number): Readings {
  let today = '';
  const used = new Map<string, number>();
  return {
    async take({ id }, now = new Date()) {
      if (today !== dayOf(now)) {
        today = dayOf(now);
        used.clear();
      }
      const before = used.get(id) ?? 0;
      if (before >= most) return false;
      used.set(id, before + 1);
      return true;
    },
  };
}

export function readingsInDatabase(db: PrismaClient, most: number): Readings {
  return {
    async take(asker, now = new Date()) {
      await ensureProfile(db, asker);
      const taken = await db.$executeRaw`
        INSERT INTO readings (profile_id, day, used)
        VALUES (${asker.id}::uuid, ${dayOf(now)}::date, 1)
        ON CONFLICT (profile_id) DO UPDATE
        SET day = excluded.day,
            used = CASE WHEN readings.day = excluded.day THEN readings.used + 1 ELSE 1 END
        WHERE readings.day <> excluded.day OR readings.used < ${most}`;
      return taken === 1;
    },
  };
}
