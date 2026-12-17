import { prisma } from '@wird/database';
import { env } from '../config/env';

export { prisma };

export type DatabaseConnectionStatus = 'connected' | 'disconnected' | 'unconfigured';

export async function checkDatabaseHealth(): Promise<{
  configured: boolean;
  status: DatabaseConnectionStatus;
}> {
  if (!env.DATABASE_URL) {
    return { configured: false, status: 'unconfigured' };
  }

  try {
    await prisma.$queryRaw`SELECT 1`;
    return { configured: true, status: 'connected' };
  } catch {
    return { configured: true, status: 'disconnected' };
  }
}
