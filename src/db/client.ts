import 'server-only';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/client';

const shared = globalThis as unknown as { gatefoldDb?: PrismaClient };

/** Null until DATABASE_URL is set. The app then keeps libraries on the device. */
export function getDb(): PrismaClient | null {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) return null;
  shared.gatefoldDb ??= new PrismaClient({ adapter: new PrismaPg({ connectionString, max: 5 }) });
  return shared.gatefoldDb;
}
