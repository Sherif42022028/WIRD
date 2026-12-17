import type { HealthStatus } from '@wird/shared-types';
import { env } from '../config/env';
import { checkDatabaseHealth } from '../database/client';

export async function getHealthStatus(): Promise<HealthStatus> {
  const database = await checkDatabaseHealth();
  const isHealthy = database.status === 'connected' || database.status === 'unconfigured';

  return {
    status: isHealthy ? 'ok' : 'degraded',
    service: '@wird/api',
    version: '0.1.0',
    environment: env.NODE_ENV,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    database,
  };
}
