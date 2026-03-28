/**
 * Project Documentation & Examples
 */

# Financial Assistant - Complete Examples

## 1. cURL Examples

### Health Check
```bash
curl http://localhost:3000/health
```

### Ask Query
```bash
curl -X POST http://localhost:3000/api/query \
  -H "Content-Type: application/json" \
  -d '{"query": "What is TCS dividend yield?"}'
```

### Get Stock
```bash
curl http://localhost:3000/api/stock/TCS
curl http://localhost:3000/api/stock/INFY
```

### Ingest Data
```bash
curl -X POST http://localhost:3000/api/ingest
```

## 2. Python Client Example

```python
import requests
import json

BASE_URL = "http://localhost:3000/api"

class FinancialAssistant:
    def __init__(self, base_url=BASE_URL):
        self.base_url = base_url
    
    def ask_query(self, query):
        """Ask a financial question"""
        response = requests.post(
            f"{self.base_url}/query",
            json={"query": query}
        )
        return response.json()
    
    def get_stock(self, symbol):
        """Get stock information"""
        response = requests.get(
            f"{self.base_url}/stock/{symbol}"
        )
        return response.json()

# Usage
client = FinancialAssistant()

# Ask query
result = client.ask_query("Compare TCS vs Infosys")
print(result['data']['response'])

# Get stock
stock = client.get_stock("TCS")
print(f"TCS: ₹{stock['data']['price']}")
```

## 3. JavaScript/Node.js Client

```javascript
// financialClient.js
const axios = require('axios');

class FinancialAssistant {
  constructor(baseUrl = 'http://localhost:3000/api') {
    this.client = axios.create({
      baseURL: baseUrl,
      timeout: 10000
    });
  }

  async askQuery(query) {
    try {
      const response = await this.client.post('/query', { query });
      return response.data;
    } catch (error) {
      console.error('Query failed:', error.message);
      throw error;
    }
  }

  async getStock(symbol) {
    try {
      const response = await this.client.get(`/stock/${symbol}`);
      return response.data;
    } catch (error) {
      console.error('Stock fetch failed:', error.message);
      throw error;
    }
  }

  async health() {
    try {
      const response = await this.client.get('/health');
      return response.data;
    } catch (error) {
      return { success: false, message: 'Server unavailable' };
    }
  }
}

// Usage
const client = new FinancialAssistant();

(async () => {
  // Check health
  const status = await client.health();
  console.log('Status:', status);

  // Query
  const result = await client.askQuery('What are the best tech stocks?');
  console.log('Response:', result.data.response);

  // Stock info
  const stock = await client.getStock('TCS');
  console.log('Stock:', stock.data);
})();

module.exports = FinancialAssistant;
```

## 4. React Component Example

```jsx
// FinancialQuery.jsx
import React, { useState } from 'react';
import axios from 'axios';

const FinancialQuery = () => {
  const [query, setQuery] = useState('');
  const [response, setResponse] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleQuery = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const result = await axios.post(
        'http://localhost:3000/api/query',
        { query }
      );
      setResponse(result.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Query failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="query-container">
      <form onSubmit={handleQuery}>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ask about stocks..."
          disabled={loading}
        />
        <button type="submit" disabled={loading}>
          {loading ? 'Loading...' : 'Ask'}
        </button>
      </form>

      {error && <div className="error">{error}</div>}
      {response && (
        <div className="response">
          <p><strong>Q:</strong> {response.query}</p>
          <p><strong>A:</strong> {response.response}</p>
          <small>Source: {response.source}</small>
        </div>
      )}
    </div>
  );
};

export default FinancialQuery;
```

## 5. Advanced Query Examples

### Financial Analysis
```bash
curl -X POST http://localhost:3000/api/query \
  -d '{"query": "What is the P/E ratio of Indian tech companies?"}' \
  -H "Content-Type: application/json"
```

### Sector Comparison
```bash
curl -X POST http://localhost:3000/api/query \
  -d '{"query": "Compare performance of IT vs Banking sector"}' \
  -H "Content-Type: application/json"
```

### Risk Assessment
```bash
curl -X POST http://localhost:3000/api/query \
  -d '{"query": "What are the risks in tech stocks now?"}' \
  -H "Content-Type: application/json"
```

## 6. Batch Processing

```javascript
// Batch query processor
async function batchQuery(queries) {
  const results = [];
  
  for (const query of queries) {
    try {
      const response = await fetch('http://localhost:3000/api/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query })
      });
      
      const data = await response.json();
      results.push({ query, response: data.data.response });
      
      // Rate limit: wait 2 seconds
      await new Promise(r => setTimeout(r, 2000));
    } catch (error) {
      results.push({ query, error: error.message });
    }
  }
  
  return results;
}

// Usage
const queries = [
  "Summarize TCS",
  "What is Infosys's latest PE ratio?",
  "Compare HDFC vs ICICI"
];

batchQuery(queries).then(console.log);
```

## 7. Error Handling

```javascript
async function safeQuery(query) {
  try {
    const response = await fetch('http://localhost:3000/api/query', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query })
    });

    if (response.status === 429) {
      console.log('Rate limited. Retrying...');
      await new Promise(r => setTimeout(r, 5000));
      return safeQuery(query);
    }

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    
    if (!data.success) {
      throw new Error(data.message);
    }

    return data.data;
  } catch (error) {
    console.error('Query failed:', error);
    throw error;
  }
}
```

## 8. Caching Strategy

```javascript
// Local caching layer
const queryCache = new Map();

async function getCachedQuery(query) {
  // Check local cache first
  if (queryCache.has(query)) {
    console.log('Local cache hit');
    return queryCache.get(query);
  }

  // Query API
  const response = await fetch('http://localhost:3000/api/query', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query })
  });

  const data = await response.json();
  
  // Cache for 5 minutes
  queryCache.set(query, data.data);
  setTimeout(() => queryCache.delete(query), 5 * 60 * 1000);

  return data.data;
}
```

## 9. Monitoring & Logging

```javascript
// Add request tracking
async function trackedQuery(query) {
  const startTime = Date.now();
  
  try {
    const response = await fetch('http://localhost:3000/api/query', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query })
    });

    const duration = Date.now() - startTime;
    console.log(`Query successful in ${duration}ms`);
    
    return response.json();
  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`Query failed after ${duration}ms:`, error);
    throw error;
  }
}
```

## 10. Integration with Dashboard

```javascript
// Dashboard data fetcher
class DashboardData {
  async getMarketOverview() {
    const stocks = ['TCS', 'INFY', 'RELIANCE'];
    const data = [];

    for (const symbol of stocks) {
      try {
        const response = await fetch(
          `http://localhost:3000/api/stock/${symbol}`
        );
        const stock = await response.json();
        data.push(stock.data);
      } catch (error) {
        console.error(`Failed to fetch ${symbol}:`, error);
      }
    }

    return data;
  }

  async getTrendingQueries() {
    return [
      "What's the current market sentiment?",
      "Best performing tech stocks",
      "Dividend stocks to buy"
    ];
  }
}
```
