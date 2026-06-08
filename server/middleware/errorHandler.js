/**
 * errorHandler.js
 * 
 * Global Express error-handling middleware.
 * Must be registered LAST in server.js after all routes.
 * 
 * Catches all errors passed via next(err) or thrown in async handlers.
 * Normalizes them into our standard { success: false, message } response format.
 * 
 * @param {Error}    err  - The error object
 * @param {Request}  req  - Express request
 * @param {Response} res  - Express response
 * @param {Function} next - Express next (required as 4th param even if unused)
 */
const errorHandler = (err, req, res, next) => { // eslint-disable-line no-unused-vars
  // Log the error internally for server-side debugging.
  // In production, this would go to a logging service like Datadog or CloudWatch.
  // We log the full error object not just the message so the stack trace is visible
  // in the terminal.
  console.error(`[ErrorHandler] ${err.name}: ${err.message}`);

  // ── Multer-specific errors ──────────────────────────────────────────────────
  // Multer throws errors with err.name === 'MulterError' for things like:
  // file too large (LIMIT_FILE_SIZE), unexpected field name (UNEXPECTED_FIELD), etc.
  // We surface these as 400 Bad Request with a clean message.
  if (err.name === 'MulterError') {
    const message = err.code === 'LIMIT_FILE_SIZE'
      ? 'File is too large. Maximum size is 5MB.'
      : `File upload error: ${err.message}`;

    return res.status(400).json({
      success: false,
      message,
    });
  }

  // ── Our custom ApiError ─────────────────────────────────────────────────────
  // isOperational = true means we threw this intentionally from a service or controller.
  // Use its statusCode and message directly — they are already user-friendly.
  if (err.isOperational) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
  }

  // ── Unknown / programmer errors ─────────────────────────────────────────────
  // Something unexpected happened — a null dereference, a missing method, etc.
  // We do NOT expose internal details to the client (security).
  // In development, include the stack trace to help debugging.
  // In production, return a generic message.
  const isDevEnv = process.env.NODE_ENV === 'development';

  return res.status(500).json({
    success: false,
    message: 'Internal server error. Please try again later.',
    // Only include stack trace in development mode.
    // Never expose stack traces in production — they reveal file paths and logic.
    ...(isDevEnv && { stack: err.stack }),
  });
};

export default errorHandler;