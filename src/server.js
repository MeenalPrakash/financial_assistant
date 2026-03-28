/**
 * Main Express Server
 */

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const { connectRedis } = require('./config/db');
const { errorHandler } = require('./middlewares/errorHandler');
const queryRoutes = require('./routes/queryRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// ============ Middleware Setup ============

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true,
}));

// Logging middleware
app.use(morgan('combined'));

// Body parser middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ============ Routes ============

app.use('/api', queryRoutes);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'Financial Assistant API',
    version: '1.0.0',
    docs: '/docs',
    endpoints: {
      health: 'GET /health',
      query: 'POST /api/query',
      stock: 'GET /api/stock/:symbol',
      ingest: 'POST /api/ingest',
    },
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint not found',
  });
});

// Global error handler
app.use(errorHandler);

// ============ Server Startup ============

const startServer = async () => {
  try {
    // Connect to Redis
    await connectRedis();

    // Start Express server
    app.listen(PORT, () => {
      console.log(`
╔═══════════════════════════════════════════╗
║   Financial Assistant Server Running      ║
║   Environment: ${process.env.NODE_ENV || 'development'}                   ║
║   Port: ${PORT}                              ║
║   Docs: http://localhost:${PORT}            ║
╚═══════════════════════════════════════════╝
      `);
    });
  } catch (error) {
    console.error('Server startup failed:', error);
    process.exit(1);
  }
};

startServer();

module.exports = app;
