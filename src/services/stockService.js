/**
 * Stock Service - Fetch and manage stock data
 */

const axios = require('axios');

class StockService {
  /**
   * Get stock summary
   * @param {string} symbol - Stock symbol (e.g., TCS, INFY)
   * @returns {Promise<Object>} - Stock data
   */
  async getStockSummary(symbol) {
    try {
      // This is a placeholder - replace with actual stock API
      // Example using Alpha Vantage, IEX, or Finnhub
      const stockData = {
        symbol: symbol.toUpperCase(),
        name: this.getCompanyName(symbol),
        price: parseFloat((Math.random() * 3000).toFixed(2)),
        change: parseFloat((Math.random() * 10 - 5).toFixed(2)),
        changePercent: parseFloat((Math.random() * 5 - 2.5).toFixed(2)),
        marketCap: `$${(Math.random() * 500000000000).toFixed(0)}`,
        peRatio: parseFloat((Math.random() * 50 + 5).toFixed(2)),
        dividend: parseFloat((Math.random() * 3).toFixed(2)),
        fiftTwoWeekHigh: parseFloat((Math.random() * 3500).toFixed(2)),
        fiftTwoWeekLow: parseFloat((Math.random() * 1500).toFixed(2)),
        lastUpdated: new Date().toISOString(),
      };

      return stockData;
    } catch (error) {
      console.error('Stock Service Error:', error.message);
      throw new Error(`Failed to fetch stock data: ${error.message}`);
    }
  }

  /**
   * Compare multiple stocks
   * @param {Array<string>} symbols - Array of stock symbols
   * @returns {Promise<Array>} - Comparison data
   */
  async compareStocks(symbols) {
    try {
      const comparisons = await Promise.all(
        symbols.map((symbol) => this.getStockSummary(symbol))
      );
      return comparisons;
    } catch (error) {
      console.error('Stock Comparison Error:', error.message);
      throw error;
    }
  }

  /**
   * Get historical data for a stock
   * @param {string} symbol - Stock symbol
   * @param {string} period - Time period (1m, 3m, 6m, 1y)
   * @returns {Promise<Array>} - Historical data points
   */
  async getHistoricalData(symbol, period = '1m') {
    try {
      // Placeholder for historical data
      const dataPoints = [];
      const days = { '1m': 30, '3m': 90, '6m': 180, '1y': 365 };
      const count = days[period] || 30;

      for (let i = 0; i < count; i++) {
        dataPoints.push({
          date: new Date(Date.now() - i * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          close: parseFloat((Math.random() * 3000).toFixed(2)),
          high: parseFloat((Math.random() * 3200).toFixed(2)),
          low: parseFloat((Math.random() * 2800).toFixed(2)),
          volume: Math.floor(Math.random() * 100000000),
        });
      }

      return dataPoints.reverse();
    } catch (error) {
      console.error('Historical Data Error:', error.message);
      throw error;
    }
  }

  /**
   * Helper method to get company name from symbol
   * @param {string} symbol - Stock symbol
   * @returns {string} - Company name
   */
  getCompanyName(symbol) {
    const companies = {
      TCS: 'Tata Consultancy Services',
      INFY: 'Infosys',
      RELIANCE: 'Reliance Industries',
      HDFC: 'HDFC Bank',
      ICICI: 'ICICI Bank',
      SBI: 'State Bank of India',
    };
    return companies[symbol.toUpperCase()] || symbol;
  }
}

module.exports = new StockService();
