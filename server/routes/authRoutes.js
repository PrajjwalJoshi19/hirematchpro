/**
 * authRoutes.js
 *
 * Express Router for all /api/v1/auth/* endpoints.
 *
 * Routes:
 *   POST /api/v1/auth/register  — create account, returns token
 *   POST /api/v1/auth/login     — authenticate, returns token
 *   GET  /api/v1/auth/me        — get current user (protected)
 */

import { Router } from 'express';
import { register, login, getMe } from '../controllers/authController.js';
import auth from '../middleware/auth.js';

const router = Router();

// Public routes — no JWT required
router.post('/register', register);
router.post('/login', login);

// Protected route — auth middleware verifies JWT before getMe runs
router.get('/me', auth, getMe);

export default router;