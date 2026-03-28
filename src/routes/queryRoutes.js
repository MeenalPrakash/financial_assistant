/**
 * Query Routes
 */

const express = require('express');
const queryController = require('../controllers/queryController');
const { queryLimiter, strictLimiter } = require('../middlewares/rateLimiter');

const router = express.Router();

// Public routes
router.get('/health', queryController.healthCheck);

// Query routes with rate limiting
router.post('/query', queryLimiter, queryController.askQuery);
router.get('/stock/:symbol', queryLimiter, queryController.getStockSummary);

// Data ingestion with strict rate limiting
router.post('/ingest', strictLimiter, queryController.ingestData);

module.exports = router;
