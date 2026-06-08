/**
 * authController.js
 *
 * HTTP handlers for authentication endpoints.
 * Each function: read req → validate → call service/model → send res.
 * No business logic lives here — that is in models and services.
 */

import User from '../models/User.js';
import { generateToken } from '../services/authService.js';
import ApiError from '../utils/ApiError.js';

// ─── Register ──────────────────────────────────────────────────────────────────

/**
 * POST /api/v1/auth/register
 *
 * Creates a new user account.
 * The User model's pre-save hook automatically hashes the password.
 *
 * Request body: { name, email, password }
 * Response 201: { user: { id, name, email }, token }
 * Response 400: missing fields or invalid email
 * Response 409: email already registered
 *
 * @param {Request}  req
 * @param {Response} res
 * @param {Function} next
 */
export const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    // ── Input validation ──────────────────────────────────────────────────────
    if (!name || !email || !password) {
      throw new ApiError(400, 'Name, email, and password are all required.');
    }

    if (typeof name !== 'string' || name.trim().length < 2) {
      throw new ApiError(400, 'Name must be at least 2 characters.');
    }

    // Minimum password length — enforced here rather than in the model
    // because the model's password field is optional (for OAuth users).
    if (password.length < 6) {
      throw new ApiError(400, 'Password must be at least 6 characters.');
    }

    // ── Duplicate email check ─────────────────────────────────────────────────
    // We check manually and return 409 Conflict rather than letting Mongoose
    // throw a duplicate key error (which is a less clear message for the client).
    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      throw new ApiError(409, 'An account with this email already exists. Please log in instead.');
    }

    // ── Create user ──────────────────────────────────────────────────────────
    // User.create() calls new User(data).save() internally.
    // The pre-save hook fires and hashes the password before the write.
    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password, // plain text — pre-save hook hashes it before writing to MongoDB
    });

    // ── Generate JWT ──────────────────────────────────────────────────────────
    const token = generateToken(user._id);

    // 201 Created — a new resource was created (not 200 which means "found existing")
    return res.status(201).json({
      success: true,
      data: {
        // user.toJSON() is called automatically by res.json().
        // Our toJSON override removes password and __v.
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
        },
        token,
      },
    });

  } catch (error) {
    next(error);
  }
};

// ─── Login ────────────────────────────────────────────────────────────────────

/**
 * POST /api/v1/auth/login
 *
 * Authenticates an existing user and returns a JWT.
 *
 * Security note: we return the SAME error message for "user not found" and
 * "wrong password" — "Invalid credentials". This prevents user enumeration
 * attacks where an attacker discovers which emails are registered by trying
 * different emails and watching for different error messages.
 *
 * Request body: { email, password }
 * Response 200: { user: { id, name, email }, token }
 * Response 400: missing fields
 * Response 401: wrong credentials or OAuth account
 *
 * @param {Request}  req
 * @param {Response} res
 * @param {Function} next
 */
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // ── Input validation ──────────────────────────────────────────────────────
    if (!email || !password) {
      throw new ApiError(400, 'Email and password are required.');
    }

    // ── Find user ─────────────────────────────────────────────────────────────
    // We explicitly select the password field back in because our default
    // toJSON strips it — but we need it here to call comparePassword.
    // '+password' means "include password even though it would normally be excluded"
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');

    // User not found — return same message as wrong password (prevent enumeration)
    if (!user) {
      throw new ApiError(401, 'Invalid credentials.');
    }

    // ── OAuth account check ───────────────────────────────────────────────────
    // An OAuth user (Google login) has no password in the database.
    // They cannot log in with email/password — they must use the OAuth flow.
    if (!user.password) {
      throw new ApiError(401, 'This account uses Google Sign-In. Please use the Google login button.');
    }

    // ── Password comparison ───────────────────────────────────────────────────
    // bcrypt.compare re-hashes the candidate password with the stored salt
    // and compares. Returns true if match, false if wrong.
    const isPasswordCorrect = await user.comparePassword(password);

    if (!isPasswordCorrect) {
      // Same message as "user not found" — prevents enumeration
      throw new ApiError(401, 'Invalid credentials.');
    }

    // ── Generate JWT ──────────────────────────────────────────────────────────
    const token = generateToken(user._id);

    return res.status(200).json({
      success: true,
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
        },
        token,
      },
    });

  } catch (error) {
    next(error);
  }
};

// ─── Get Current User ─────────────────────────────────────────────────────────

/**
 * GET /api/v1/auth/me
 *
 * Returns the profile of the currently authenticated user.
 * The auth middleware already fetched and validated the user.
 * This controller just returns what middleware already attached.
 *
 * Used by the React frontend to: check if a stored token is still valid,
 * load user display name on page refresh without re-login.
 *
 * @param {Request}  req - req.user populated by auth middleware
 * @param {Response} res
 */
export const getMe = async (req, res) => {
  // req.user is the full Mongoose User document minus password
  // (set by auth middleware)
  return res.status(200).json({
    success: true,
    data: {
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        createdAt: req.user.createdAt,
      },
    },
  });
};