/**
 * Data Ingestion Script
 * Fetches stock data and creates embeddings for vector DB
 */

require('dotenv').config();

const embeddingService = require('../src/services/embeddingService');
const cacheService = require('../src/services/cacheService');
const stockService = require('../src/services/stockService');
const { connectRedis } = require('../src/config/db');

// Mock financial documents to ingest
const FINANCIAL_DOCUMENTS = [
  {
    id: 'tcs-overview',
    symbol: 'TCS',
    title: 'TCS - Company Overview',
    content: `
      Tata Consultancy Services (TCS) is an Indian multinational IT services and consulting company.
      Headquarters: Mumbai, India
      Founded: 1968
      Employees: 600,000+
      Market Cap: $150 billion
      Revenue: $28 billion
      Key Services: Consulting, IT Services, Business Solutions
      Recent Growth: 15% YoY
    `,
  },
  {
    id: 'infosys-overview',
    symbol: 'INFY',
    title: 'Infosys - Company Overview',
    content: `
      Infosys Limited is an Indian multinational IT services company.
      Headquarters: Bangalore, India
      Founded: 1981
      Employees: 350,000+
      Market Cap: $68 billion
      Revenue: $21 billion
      Key Services: Digital Transformation, Cloud Services, Consulting
      Recent Growth: 12% YoY
    `,
  },
  {
    id: 'market-overview',
    title: 'Indian Stock Market Overview',
    content: `
      The Indian stock market has shown strong growth in recent years.
      Nifty 50 Index: Current level
      Sensex: Strong performer
      Tech stocks: Leading gainers
      Inflation: 5.2%
      Interest Rates: 6.5%
      FDI Inflows: Projected strong growth
    `,
  },
];

async function ingestData() {
  try {
    console.log('📊 Starting data ingestion...\n');

    // Connect to Redis for caching embeddings
    await connectRedis();
    console.log('✓ Connected to Redis\n');

    console.log('🔄 Generating embeddings for documents...\n');

    // Process each document
    for (const doc of FINANCIAL_DOCUMENTS) {
      console.log(`Processing: ${doc.title}`);

      try {
        // Generate embedding
        const embedding = await embeddingService.generateEmbedding(doc.content);

        // Store in cache (as mock vector DB)
        const vectorKey = `vector:${doc.id}`;
        await cacheService.set(
          vectorKey,
          {
            id: doc.id,
            symbol: doc.symbol,
            title: doc.title,
            embedding: embedding.slice(0, 10), // Store first 10 dimensions for demo
            embeddingDimensions: embedding.length,
            contentLength: doc.content.length,
            ingestionTime: new Date().toISOString(),
          },
          86400 * 30 // 30 days TTL
        );

        console.log(`  ✓ Embedding generated (${embedding.length} dimensions)`);
        console.log(`  ✓ Stored in vector DB\n`);

        // Add a small delay to avoid rate limiting
        await new Promise((resolve) => setTimeout(resolve, 1000));
      } catch (error) {
        console.error(`  ✗ Error processing ${doc.title}:`, error.message);
      }
    }

    console.log('📈 Fetching stock data...\n');

    // Fetch current stock data
    const symbols = ['TCS', 'INFY', 'RELIANCE'];
    for (const symbol of symbols) {
      try {
        const stockData = await stockService.getStockSummary(symbol);
        console.log(`${symbol}: ₹${stockData.price} (${stockData.changePercent:+.2f}%)`);
      } catch (error) {
        console.error(`Error fetching ${symbol}:`, error.message);
      }
    }

    console.log('\n✅ Data ingestion completed successfully!');
    console.log(`Processed: ${FINANCIAL_DOCUMENTS.length} documents`);
    console.log(`Stock symbols: ${symbols.length}`);
    console.log('\nNext steps:');
    console.log('1. Configure your vector database (FAISS/Pinecone)');
    console.log('2. Update the retrieval logic in controllers');
    console.log('3. Start the server: npm run dev');

    process.exit(0);
  } catch (error) {
    console.error('❌ Data ingestion failed:', error.message);
    process.exit(1);
  }
}

// Run ingestion
ingestData();
