/**
 * authService.js
 *
 * Authentication helper functions.
 * Currently contains only token generation.
 * Future additions: OAuth token exchange, refresh token rotation, etc.
 */

import jwt from 'jsonwebtoken';

/**
 * Generates a signed JWT token for a given user ID.
 *
 * The token payload contains only the user ID.
 * We do not put email, name, or roles in the token because:
 *   1. The token would need to be reissued every time these change
 *   2. Stale data in the token could cause security issues
 *   3. The auth middleware fetches fresh user data from DB on each request anyway
 *
 * @param {string|ObjectId} userId - MongoDB ObjectId of the user
 * @returns {string} - Signed JWT string, valid for 7 days
 */
export const generateToken = (userId) => {
  return jwt.sign(
    // Payload: the data encoded inside the token
    // We convert userId to string — ObjectId is not a plain JavaScript type
    { id: userId.toString() },

    // Secret: used to sign and verify the token
    // Must match in both sign() and verify() calls
    process.env.JWT_SECRET,

    // Options
    {
      // expiresIn adds an 'exp' claim to the payload automatically.
      // '7d' = 7 days. Other formats: '1h', '30m', '365d'
      // After expiry, jwt.verify() throws TokenExpiredError
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    }
  );
};