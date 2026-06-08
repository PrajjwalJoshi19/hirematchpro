/**
 * db.js
 *
 * MongoDB connection setup using Mongoose.
 *
 * Called once at server startup. Mongoose maintains the connection pool
 * for the lifetime of the process — we do not call connect() per request.
 *
 * Why process.exit(1) on failure?
 * If the database is unreachable at startup, every API endpoint that touches
 * data will throw errors. It is better to crash loudly and clearly than to
 * run a server that silently fails on every request. Exit code 1 signals
 * failure to the OS (and to deployment platforms like Render, which will
 * restart the process automatically).
 */

import mongoose from 'mongoose';

/**
 * Connects to MongoDB Atlas using the URI from environment variables.
 * Logs success or failure. Exits the process on failure.
 *
 * @returns {Promise<void>}
 */
const connectDB = async () => {
  try {
    // mongoose.connect returns a Mongoose instance — we destructure connection
    // from it to log the host name (e.g., cluster0.abcde.mongodb.net)
    const conn = await mongoose.connect(process.env.MONGODB_URI);

    console.log(`✅ MongoDB connected: ${conn.connection.host}`);

    // Mongoose automatically handles reconnection after the initial connection.
    // If the connection drops mid-run, Mongoose will retry in the background.
    // We listen for these events to log them for visibility.
    mongoose.connection.on('disconnected', () => {
      console.warn('⚠️  MongoDB disconnected. Mongoose will attempt to reconnect...');
    });

    mongoose.connection.on('reconnected', () => {
      console.log('✅ MongoDB reconnected');
    });

  } catch (error) {
    // Log the full error message so we know exactly why connection failed
    // (wrong password, IP not whitelisted, wrong URI, etc.)
    console.error(`❌ MongoDB connection failed: ${error.message}`);

    // Exit with code 1 (failure). Deployment platforms detect this and restart.
    // Without this, the server would start but every DB operation would fail silently.
    process.exit(1);
  }
};

export default connectDB;