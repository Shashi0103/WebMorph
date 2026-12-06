import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { seedDatabase } from './seedData.js';

async function run() {
  await connectDatabase();
  const result = await seedDatabase(true);
  console.log('[MorphUI Seed] Complete:', result);
  await disconnectDatabase();
}

run().catch((err) => {
  console.error('[MorphUI Seed] Failed:', err);
  process.exit(1);
});
