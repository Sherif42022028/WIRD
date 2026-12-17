import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  wirdPrisma?: PrismaClient;
};

export const prisma: PrismaClient =
  globalForPrisma.wirdPrisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.wirdPrisma = prisma;
}

export * from '@prisma/client';
