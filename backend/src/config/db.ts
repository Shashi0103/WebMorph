import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { env } from './env.js';

let memoryServer: MongoMemoryServer | null = null;
let dbMode: 'mongodb' | 'in-memory' = 'mongodb';

export function getDbMode(): 'mongodb' | 'in-memory' {
  return dbMode;
}

export async function connectDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  // In test or explicit in-memory mode, check if MONGODB_URI was explicitly overridden
  const tryExternalFirst = env.NODE_ENV !== 'test' && Boolean(process.env.MONGODB_URI);

  if (tryExternalFirst) {
    try {
      await mongoose.connect(env.MONGODB_URI, {
        serverSelectionTimeoutMS: 3000,
      });
      dbMode = 'mongodb';
      console.log(`[MorphUI DB] Connected to MongoDB: ${env.MONGODB_URI.replace(/\/\/.*@/, '//***@')}`);
      return;
    } catch (err) {
      if (!env.USE_IN_MEMORY_DB) {
        throw err;
      }
      console.warn('[MorphUI DB] External MongoDB unreachable, starting in-memory MongoDB for demo...');
    }
  } else if (!env.USE_IN_MEMORY_DB) {
    await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    dbMode = 'mongodb';
    console.log('[MorphUI DB] Connected to MongoDB.');
    return;
  }

  memoryServer = await MongoMemoryServer.create({
    instance: {
      dbName: 'morphui',
    },
  });
  const uri = memoryServer.getUri();
  await mongoose.connect(uri);
  dbMode = 'in-memory';
  console.log('[MorphUI DB] Connected to in-memory MongoDB instance.');
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
