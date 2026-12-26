import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { PrismaClient } from '@/db/generated/client';
import { readingsInDatabase, readingsInMemory, type Readings } from './readings';

vi.mock('server-only', () => ({}));

const url = process.env.TEST_DATABASE_URL;
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url ?? '' }) });
afterAll(() => db.$disconnect());

const someone = () => ({ id: randomUUID(), name: 'Test listener' });
const homes: [string, boolean, (most: number) => Readings][] = [
  ['in memory', true, readingsInMemory],
  ['in Postgres', Boolean(url), (most) => readingsInDatabase(db, most)],
];

for (const [name, here, open] of homes)
  describe.skipIf(!here)(`readings for the day, ${name}`, () => {
    const morning = new Date('2026-12-25T06:00:00Z');
    const evening = new Date('2026-12-25T23:59:00Z');
    const tomorrow = new Date('2026-12-26T00:00:00Z');

    it('gives each listener their own share', async () => {
      const readings = open(2);
      const [sam, ida] = [someone(), someone()];
      expect(await readings.take(sam, morning)).toBe(true);
      expect(await readings.take(sam, morning)).toBe(true);
      expect(await readings.take(sam, evening)).toBe(false);
      expect(await readings.take(ida, evening)).toBe(true);
    });

    it('starts again the next day', async () => {
      const readings = open(1);
      const sam = someone();
      expect(await readings.take(sam, evening)).toBe(true);
      expect(await readings.take(sam, evening)).toBe(false);
      expect(await readings.take(sam, tomorrow)).toBe(true);
      expect(await readings.take(sam, tomorrow)).toBe(false);
    });

    it('never gives more, even when all are asked for at once', async () => {
      const readings = open(3);
      const sam = someone();
      const answers = await Promise.all(Array.from({ length: 10 }, () => readings.take(sam)));
      expect(answers.filter(Boolean)).toHaveLength(3);
    });
  });
