import http from 'http';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { connectDatabase } from './config/db.js';
import { seedDatabase } from './seed/seedData.js';
import { initSocketIO } from './utils/socket.js';

async function startServer() {
  await connectDatabase();
  const seedResult = await seedDatabase(false);
  console.log('[MorphUI Seed]', seedResult);

  const app = createApp();
  const server = http.createServer(app);
  initSocketIO(server);

  server.listen(env.PORT, () => {
    console.log(`[MorphUI Backend] Listening on http://localhost:${env.PORT}`);
    console.log(
      `[MorphUI AI] Mode: ${env.GEMINI_API_KEY ? `Google Gemini (${env.GEMINI_MODEL})` : 'Deterministic Demo AI Mode'}`
    );
  });
}

startServer().catch((err) => {
  console.error('[MorphUI Backend] Fatal startup error:', err);
  process.exit(1);
});
