/**
 * Query Controller - Handle financial queries
 */

const llmService = require('../services/llmService');
const embeddingService = require('../services/embeddingService');
const cacheService = require('../services/cacheService');
const stockService = require('../services/stockService');
const { asyncHandler, AppError } = require('../middlewares/errorHandler');

/**
 * POST /api/query
 * Main query endpoint - Ask financial questions
 */
exports.askQuery = asyncHandler(async (req, res) => {
  const { query } = req.body;

  if (!query || query.trim().length === 0) {
    throw new AppError('Query cannot be empty', 400);
  }

  // Generate cache key
  const cacheKey = cacheService.generateKey('query', query.toLowerCase());

  // Check cache
  const cachedResponse = await cacheService.get(cacheKey);
  if (cachedResponse) {
    return res.status(200).json({
      success: true,
      data: cachedResponse,
      source: 'cache',
    });
  }

  // Generate query embedding
  const queryEmbedding = await embeddingService.generateEmbedding(query);

  // TODO: Implement vector similarity search in your vector DB
  // For now, we'll use mock context
  const context = await getMockContext(query);

  // Generate LLM response
  const response = await llmService.generateResponse(query, context);

  const result = {
    query,
    response,
    timestamp: new Date().toISOString(),
  };

  // Cache the response
  await cacheService.set(cacheKey, result, parseInt(process.env.CACHE_TTL) || 600);

  res.status(200).json({
    success: true,
    data: result,
    source: 'live',
  });
});

/**
 * GET /api/stock/:symbol
 * Get stock summary and key metrics
 */
exports.getStockSummary = asyncHandler(async (req, res) => {
  const { symbol } = req.params;

  if (!symbol) {
    throw new AppError('Stock symbol is required', 400);
  }

  // Check cache
  const cacheKey = cacheService.generateKey('stock', symbol.toUpperCase());
  const cachedStock = await cacheService.get(cacheKey);

  if (cachedStock) {
    return res.status(200).json({
      success: true,
      data: cachedStock,
      source: 'cache',
    });
  }

  // Fetch stock data
  const stockData = await stockService.getStockSummary(symbol);

  // Cache it
  await cacheService.set(cacheKey, stockData, 300);

  res.status(200).json({
    success: true,
    data: stockData,
    source: 'live',
  });
});

/**
 * POST /api/ingest
 * Ingest stock data and create embeddings
 */
exports.ingestData = asyncHandler(async (req, res) => {
  // This would typically be called from scripts/ingestData.js
  // In production, this would fetch real data and store embeddings

  res.status(202).json({
    success: true,
    message: 'Data ingestion started. Check logs for progress.',
  });
});

/**
 * GET /health
 * Health check endpoint
 */
exports.healthCheck = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString(),
  });
});

/**
 * Helper function to get mock context
 * TODO: Replace with actual vector DB retrieval
 */
async function getMockContext(query) {
  const mockContexts = {
    tcs: `
      TCS (Tata Consultancy Services) is India's largest IT services company.
      Current Price: ₹3,500
      Market Cap: $150 billion
      P/E Ratio: 22.5
      Dividend Yield: 1.5%
      52-week High: ₹3,850
      52-week Low: ₹2,900
      Recent Performance: +15% YoY
      Key Segments: IT Services, Business Solutions, Consulting
    `,
    infosys: `
      Infosys is a global leader in consulting and IT services.
      Current Price: ₹1,450
      Market Cap: $68 billion
      P/E Ratio: 18.2
      Dividend Yield: 2.1%
      52-week High: ₹1,650
      52-week Low: ₹1,200
      Recent Performance: +12% YoY
      Key Business: Digital Transformation, Cloud Services
    `,
  };

  const keywords = query.toLowerCase();
  for (const [key, context] of Object.entries(mockContexts)) {
    if (keywords.includes(key)) {
      return context;
    }
  }

  return `
    General Stock Market Context:
    Current market conditions show mixed sentiment.
    Tech stocks have shown resilience with 8% gains YTD.
    Interest rates remain stable at 6.5%.
    Inflation is trending at 5.2%.
  `;
}

module.exports = exports;
