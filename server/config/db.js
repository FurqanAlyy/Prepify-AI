const mongoose = require('mongoose');
const { env } = require('./env');

const MAX_RETRIES = 5;
const RETRY_INTERVAL_MS = 5000;

let retryCount = 0;

/**
 * Connects to MongoDB with exponential-backoff retry logic.
 * Skips silently if MONGO_URI is not configured (Phase 1 convenience).
 */
const connectDB = async () => {
  if (!env.MONGO_URI) {
    console.warn('⚠️  Skipping DB connection — set MONGO_URI in .env to enable');
    return;
  }

  try {
    const conn = await mongoose.connect(env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    retryCount = 0;
    console.log(`✅ MongoDB connected: ${conn.connection.host}`);
  } catch (err) {
    retryCount += 1;
    console.error(`❌ MongoDB connection failed (attempt ${retryCount}/${MAX_RETRIES}): ${err.message}`);

    if (retryCount >= MAX_RETRIES) {
      console.error('❌ Max retries reached. Exiting process.');
      process.exit(1);
    }

    const delay = RETRY_INTERVAL_MS * retryCount;
    console.log(`🔄 Retrying in ${delay / 1000}s...`);
    setTimeout(connectDB, delay);
  }
};

mongoose.connection.on('connected', () =>
  console.log('📦 Mongoose connected to MongoDB')
);
mongoose.connection.on('error', (err) =>
  console.error(`🔴 Mongoose error: ${err.message}`)
);
mongoose.connection.on('disconnected', () =>
  console.warn('⚠️  Mongoose disconnected')
);

process.on('SIGINT', async () => {
  await mongoose.connection.close();
  console.log('🔌 MongoDB connection closed — process terminated');
  process.exit(0);
});

module.exports = connectDB;
