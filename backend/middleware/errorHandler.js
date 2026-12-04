/**
 * Centralized Error Handler Middleware (Day 11 - Security & Production Hardening)
 * 
 * Guarantees:
 * 1. No stack traces leaked to clients in production mode (NODE_ENV === 'production').
 * 2. Secrets, API keys, database connection strings, and JWT tokens are sanitized.
 * 3. Consistent JSON contract: { success: false, code, message, error }
 * 4. Specific handlers for Mongoose CastError, Duplicate Key, JWT, and Zod errors.
 */

/**
 * Sanitizes sensitive strings (API keys, JWT tokens, MongoDB URIs)
 */
function sanitizeMessage(str) {
  if (typeof str !== 'string') return '';
  return str
    .replace(/(?:sk-[a-zA-Z0-9_-]{10,})/g, '[REDACTED_KEY]')
    .replace(/(?:AIza[0-9A-Za-z-_]{35})/g, '[REDACTED_KEY]')
    .replace(/(?:sk-ant-[a-zA-Z0-9_-]{10,})/g, '[REDACTED_KEY]')
    .replace(/(?:gsk_[a-zA-Z0-9_-]{10,})/g, '[REDACTED_KEY]')
    .replace(/(?:mongodb(?:\+srv)?:\/\/[^\s]+)/gi, '[REDACTED_DB_URI]')
    .replace(/(?:Bearer\s+)[a-zA-Z0-9._-]+/gi, 'Bearer [REDACTED_TOKEN]')
    .replace(/(?:eyJ[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,})/g, '[REDACTED_JWT]');
}

const errorHandler = (err, req, res, next) => {
  const isProd = process.env.NODE_ENV === 'production';
  let statusCode = err.statusCode || (res.statusCode >= 400 ? res.statusCode : 500);
  let code = err.code || 'INTERNAL_SERVER_ERROR';
  let message = err.message || 'Internal Server Error';
  let errors = err.errors;

  // Log server-side for diagnostics (with sanitized message)
  if (process.env.NODE_ENV !== 'test') {
    console.error(`[Error] [${code}] ${sanitizeMessage(err.message)}`);
  }

  // 1. Zod Validation Error
  if (err.name === 'ZodError') {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    const issues = err.issues || err.errors || [];
    errors = issues.map((e) => e.message || 'Validation error');
    message = errors[0] || 'Validation failed';
  }

  // 2. Mongoose bad ObjectId (CastError)
  else if (err.name === 'CastError') {
    statusCode = 404;
    code = 'RESOURCE_NOT_FOUND';
    message = `Resource not found with id: ${err.value}`;
  }

  // 3. Mongoose duplicate key error (code 11000)
  else if (err.code === 11000) {
    statusCode = 400;
    code = 'DUPLICATE_KEY';
    const field = err.keyValue ? Object.keys(err.keyValue)[0] : 'field';
    message = `A record with this ${field} already exists`;
  }

  // 4. Mongoose validation error
  else if (err.name === 'ValidationError') {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    errors = Object.values(err.errors || {}).map((val) => val.message);
    message = errors.join(', ') || 'Validation error';
  }

  // 5. JWT errors
  else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    code = 'INVALID_TOKEN';
    message = 'Invalid authentication token';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    code = 'TOKEN_EXPIRED';
    message = 'Authentication token has expired';
  }

  // 6. AI Provider Errors
  else if (err.name === 'AiProviderError') {
    statusCode = err.statusCode || 502;
    code = err.code || 'AI_PROVIDER_ERROR';
    message = err.message || 'AI service error';
  }

  // 7. Rate Limiter / Daily Quota
  else if (code === 'DAILY_LIMIT_EXCEEDED' || code === 'RATE_LIMIT_EXCEEDED') {
    statusCode = 429;
  }

  // Sanitize message to guarantee no leaked secrets
  let cleanMessage = sanitizeMessage(message);

  // In production, mask internal 5xx errors
  if (isProd && statusCode >= 500) {
    cleanMessage = 'Internal Server Error';
  }

  const responsePayload = {
    success: false,
    code,
    message: cleanMessage,
    error: cleanMessage, // for compatibility with callers reading .error
  };

  if (Array.isArray(errors) && errors.length > 0) {
    responsePayload.errors = errors;
  }

  // NEVER include stack trace in production
  if (!isProd && err.stack) {
    responsePayload.stack = sanitizeMessage(err.stack);
  }

  res.status(statusCode).json(responsePayload);
};

module.exports = errorHandler;
