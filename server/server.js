/**
 * server.js — HireMatch Pro API entry point.
 * Production version: test endpoints removed, CORS restricted.
 */

import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import connectDB from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import resumeRoutes from './routes/resumeRoutes.js';
import errorHandler from './middleware/errorHandler.js';

connectDB();

const app = express();

// In production, CLIENT_URL is the Vercel domain set as an env var on Render.
// In development, falls back to localhost:5173.
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/**
 * GET /api/v1/health
 * Used by Render.com to verify the service is alive.
 * Also useful for quickly checking if the backend is awake after Render's cold start.
 */
app.get('/api/v1/health', (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      status: 'HireMatch Pro API is running',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV ?? 'development',
    },
  });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/resume', resumeRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
});

app.use(errorHandler);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`\n🚀 HireMatch Pro API running on port ${PORT}`);
  console.log(`   Environment: ${process.env.NODE_ENV ?? 'development'}`);
  console.log(`   CORS origin: ${process.env.CLIENT_URL || 'http://localhost:5173'}\n`);
});