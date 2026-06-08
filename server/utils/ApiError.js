/**
 * ApiError.js
 * 
 * Custom error class for all application-level errors.
 * Extends the native JavaScript Error class with an HTTP status code.
 * 
 * Services throw ApiError when something goes wrong.
 * The global errorHandler middleware catches all ApiErrors and sends
 * the appropriate HTTP response without any duplication of error-handling logic.
 */
class ApiError extends Error {
  /**
   * @param {number} statusCode - HTTP status code (400, 401, 403, 404, 429, 500)
   * @param {string} message    - Human-readable error message sent to the client
   */
  constructor(statusCode, message) {
    // Call the parent Error constructor with the message.
    // This sets this.message and this.stack (the stack trace string).
    super(message);

    // Store the HTTP status code so the error handler knows which status to send.
    this.statusCode = statusCode;

    // Explicitly set message again — some environments don't inherit it correctly.
    this.message = message;

    // isOperational = true means this is an expected, handled error
    // (bad input, not found, etc.) as opposed to a programmer mistake
    // like a null dereference. Error monitoring tools (Sentry, Datadog)
    // use this flag to distinguish user errors from bugs.
    this.isOperational = true;

    // Capture the stack trace, excluding the ApiError constructor frame itself.
    // This makes stack traces point to where the error was thrown,
    // not to this constructor.
    Error.captureStackTrace(this, this.constructor);
  }
}

export default ApiError;