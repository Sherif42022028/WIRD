/**
 * WIRD | وِرد — Database Seed Entrypoint
 *
 * Phase 01 Policy:
 * Per Part 18 (Project Rules), NO fabricated Quran text, placeholder Azkar,
 * or synthetic religious records are seeded here.
 *
 * Verified canonical content seeding will be executed in:
 * - Phase 03: Quran Foundation API Content Sync + Tanzil verification
 * - Phase 04: Verified Hisn al-Muslim Azkar dataset
 */
import { prisma } from '../src';

async function main(): Promise<void> {
  console.log('[wird/database] Checking database connectivity...');
  await prisma.$connect();
  console.log('[wird/database] Connected. No synthetic religious seed data inserted in Phase 01.');
}

main()
  .catch((error) => {
    console.error('[wird/database] Seed check failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
