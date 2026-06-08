/**
 * auth.js
 *
 * JWT authentication middleware.
 * Protects routes by verifying the Bearer token in the Authorization header.
 *
 * On success: populates req.user with the authenticated User document (no password)
 * On failure: calls next(ApiError) which the global errorHandler sends as 401
 *
 * Request header format expected:
 *   Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *
 * This file completely replaces the Session 2 passthrough stub.
 */

import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';

/**
 * Express middleware that verifies a JWT token and attaches the user to the request.
 *
 * Middleware chain:
 *   1. Check Authorization header exists and starts with "Bearer "
 *   2. Extract the token string after "Bearer "
 *   3. Verify token signature and expiry using jwt.verify()
 *   4. Decode the payload to get the user ID
 *   5. Fetch the user from MongoDB (fresh data, ensures user still exists)
 *   6. Attach user to req.user
 *   7. Call next() — pass control to the route handler
 *
 * @param {Request}  req
 * @param {Response} res
 * @param {Function} next - passes errors to the global errorHandler
 */
const auth = async (req, res, next) => {
  try {
    // ── Step 1: Check Authorization header ──────────────────────────────────
    const authHeader = req.headers.authorization;

    // req.headers.authorization is the raw header string.
    // Valid format: "Bearer eyJhb..."
    // We check it starts with "Bearer " (with a space) to ensure correct format.
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new ApiError(401, 'Authentication token required. Include Authorization: Bearer <token> in your request headers.');
    }

    // ── Step 2: Extract the token ────────────────────────────────────────────
    // "Bearer eyJhb..." split by ' ' gives ["Bearer", "eyJhb..."]
    // Index 1 is the token string
    const token = authHeader.split(' ')[1];

    // Edge case: "Bearer " with no token after the space
    if (!token) {
      throw new ApiError(401, 'Authentication token required. Token is missing after "Bearer ".');
    }

    // ── Step 3 & 4: Verify token and decode payload ──────────────────────────
    // jwt.verify() does three things:
    //   a) Recomputes the signature from header + payload + JWT_SECRET
    //   b) Compares to the signature in the token — throws JsonWebTokenError if mismatch
    //   c) Checks 'exp' claim against current time — throws TokenExpiredError if expired
    //   d) Returns the decoded payload object: { id: '...', iat: ..., exp: ... }
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (jwtError) {
      // jwt.verify throws typed errors we can inspect
      if (jwtError.name === 'TokenExpiredError') {
        throw new ApiError(401, 'Your session has expired. Please log in again.');
      }
      // JsonWebTokenError covers: malformed token, invalid signature, wrong secret
      throw new ApiError(401, 'Invalid authentication token. Please log in again.');
    }

    // ── Step 5: Fetch user from MongoDB ─────────────────────────────────────
    // We always fetch fresh from DB because:
    //   a) The user might have been deleted since the token was issued
    //   b) We want current user data, not stale data from the token payload
    // .select('-password') excludes the password hash from the returned document
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      // Token is valid but the user it references no longer exists in the database.
      // This happens when an account is deleted but old tokens are still in circulation.
      throw new ApiError(401, 'User account not found. The account may have been deleted.');
    }

    // ── Step 6: Attach user to request ──────────────────────────────────────
    // req.user is now available in every route handler and subsequent middleware
    // in this request's lifecycle. The User document is a full Mongoose document —
    // controllers can call req.user._id, req.user.name, req.user.email directly.
    req.user = user;

    // ── Step 7: Continue ─────────────────────────────────────────────────────
    next();

  } catch (error) {
    // Pass any error (ApiError or unexpected) to the global errorHandler
    next(error);
  }
};

export default auth;