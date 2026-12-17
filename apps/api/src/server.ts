import { createApp } from './app';
import { env } from './config/env';
import { prisma } from './database/client';
import { ensureBootstrapAdminFromEnv } from './modules/auth/auth.service';

ensureBootstrapAdminFromEnv();
const app = createApp();

const server = app.listen(env.PORT, () => {
  console.info(`[wird/api] Listening on http://localhost:${env.PORT}${env.API_PREFIX}`);
  console.info(`[wird/api] OpenAPI docs available at http://localhost:${env.PORT}/api/docs`);
});

async function shutdown(signal: string): Promise<void> {
  console.info(`[wird/api] Received ${signal}. Shutting down gracefully...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
