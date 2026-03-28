/**
 * Rate Limiter Middleware - Token bucket algorithm
 */

const rateLimit = require('express-rate-limit');

const queryLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 30, // Limit each IP to 30 requests per windowMs
  message: 'Too many queries from this IP, please try again later.',
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  skip: (req) => {
    // Skip rate limiting for health checks
    return req.path === '/health';
  },
  keyGenerator: (req) => {
    // Use X-Forwarded-For for proxied requests
    return req.headers['x-forwarded-for'] || req.ip;
  },
});

const strictLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 5, // Strict limit for sensitive operations
  message: 'Too many requests, please try again later.',
});

module.exports = { queryLimiter, strictLimiter };
