import 'server-only';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/client';

const shared = globalThis as unknown as {
  gatefoldPool?: { address: string; client: PrismaClient };
};

export function getDb(): PrismaClient | null {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) return null;
  if (shared.gatefoldPool?.address !== connectionString) {
    void shared.gatefoldPool?.client.$disconnect();
    const client = new PrismaClient({ adapter: new PrismaPg({ connectionString, max: 5 }) });
    shared.gatefoldPool = { address: connectionString, client };
  }
  return shared.gatefoldPool.client;
}
