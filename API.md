# API Reference Guide

## Base URL
```
http://localhost:3000/api
Production: https://your-domain.com/api
```

---

## Endpoints Summary

| Method | Endpoint | Rate Limit | Description |
|--------|----------|-----------|-------------|
| **GET** | `/health` | ✅ Exempt | Health check |
| **POST** | `/query` | 30/15min | Ask financial questions |
| **GET** | `/stock/:symbol` | 30/15min | Get stock summary |
| **POST** | `/ingest` | 5/1min | Trigger data ingestion |

---

## 1. Health Check

### Request
```bash
GET /health
```

### Response (200 OK)
```json
{
  "success": true,
  "message": "Server is running",
  "timestamp": "2026-03-28T10:30:00.000Z"
}
```

### Use Case
- Monitoring/uptime checks
- Load balancer health probes
- Pre-flight requests

---

## 2. Ask Query

### Request
```bash
POST /api/query
Content-Type: application/json

{
  "query": "Compare TCS vs Infosys"
}
```

### Request Body
```json
{
  "query": "string (required, min 3 chars, max 500 chars)"
}
```

### Response (200 OK)
```json
{
  "success": true,
  "data": {
    "query": "Compare TCS vs Infosys",
    "response": "TCS has a larger market cap of $150B compared to Infosys's $68B...",
    "timestamp": "2026-03-28T10:30:00.000Z"
  },
  "source": "live"
}
```

### Response Fields
- `query` - Echo of your query
- `response` - LLM-generated answer
- `timestamp` - When response was generated
- `source` - "cache" or "live"

### Error Response (429 Too Many Requests)
```json
{
  "success": false,
  "message": "Too many queries from this IP, please try again later."
}
```

### Workflow
1. Query → Rate limit check
2. Generate embedding (0.5-1s)
3. Vector search retrieval (~0.2s)
4. LLM processing (2-3s)
5. Cache result
6. Return response

### Examples

**Example 1: Stock Information**
```bash
curl -X POST http://localhost:3000/api/query \
  -H "Content-Type: application/json" \
  -d '{"query": "What is TCS dividend yield?"}'
```

**Example 2: Market Comparison**
```bash
curl -X POST http://localhost:3000/api/query \
  -H "Content-Type: application/json" \
  -d '{"query": "How do Indian tech stocks compare globally?"}'
```

**Example 3: Financial Metrics**
```bash
curl -X POST http://localhost:3000/api/query \
  -H "Content-Type: application/json" \
  -d '{"query": "What are the key financial ratios of Infosys?"}'
```

---

## 3. Get Stock Summary

### Request
```bash
GET /api/stock/TCS
```

### URL Parameters
- `symbol` - Stock symbol (required, e.g., TCS, INFY, RELIANCE)

### Response (200 OK)
```json
{
  "success": true,
  "data": {
    "symbol": "TCS",
    "name": "Tata Consultancy Services",
    "price": 3500,
    "change": 45.50,
    "changePercent": 1.32,
    "marketCap": "$150000000000",
    "peRatio": 22.50,
    "dividend": 1.50,
    "fiftTwoWeekHigh": 3850,
    "fiftTwoWeekLow": 2900,
    "lastUpdated": "2026-03-28T10:30:00.000Z"
  },
  "source": "cache"
}
```

### Response Fields
| Field | Type | Description |
|-------|------|-------------|
| symbol | string | Stock ticker |
| name | string | Company name |
| price | number | Current price in ₹ |
| change | number | Absolute price change |
| changePercent | number | Percentage change |
| marketCap | string | Market capitalization |
| peRatio | number | Price-to-earnings ratio |
| dividend | number | Dividend yield % |
| fiftTwoWeekHigh | number | 52-week high price |
| fiftTwoWeekLow | number | 52-week low price |
| lastUpdated | string | ISO timestamp |

### Examples

```bash
# Get TCS stock
curl http://localhost:3000/api/stock/TCS

# Get Infosys stock
curl http://localhost:3000/api/stock/INFY

# Get Reliance stock
curl http://localhost:3000/api/stock/RELIANCE
```

### Error Response (429 Rate Limited)
```json
{
  "success": false,
  "message": "Too many requests, please try again later."
}
```

---

## 4. Ingest Data

### Request
```bash
POST /api/ingest
```

### Response (202 Accepted)
```json
{
  "success": true,
  "message": "Data ingestion started. Check logs for progress."
}
```

### Behavior
- Triggers background ingestion job
- Fetches latest stock data
- Generates embeddings
- Updates vector database
- Returns immediately (async)

### Rate Limiting
- Strict: 5 requests per 1 minute
- Prevents abuse of ingestion endpoint

### Example
```bash
curl -X POST http://localhost:3000/api/ingest
```

---

## Error Codes Reference

### 400 Bad Request
**Cause:** Invalid input (empty query, missing params)
```json
{
  "success": false,
  "message": "Query cannot be empty"
}
```

### 401 Unauthorized
**Cause:** Missing or invalid API key
```json
{
  "success": false,
  "message": "API key is required"
}
```

### 429 Too Many Requests
**Cause:** Rate limit exceeded
```json
{
  "success": false,
  "message": "Too many queries from this IP, please try again later."
}
```

### 500 Internal Server Error
**Cause:** Unexpected server error
```json
{
  "success": false,
  "message": "Internal Server Error"
}
```

### 503 Service Unavailable
**Cause:** Redis or OpenAI API down
```json
{
  "success": false,
  "message": "Service temporarily unavailable"
}
```

---

## Response Headers

All responses include:
```
Content-Type: application/json
X-RateLimit-Limit: 30
X-RateLimit-Remaining: 28
X-RateLimit-Reset: 1711609800
```

---

## Caching Strategy

### Query Endpoint
- **Cache TTL:** 10 minutes
- **Condition:** Exact same query text
- **Source:** Redis
- **Eviction:** LRU (Least Recently Used)

### Stock Endpoint
- **Cache TTL:** 5 minutes
- **Condition:** Same symbol
- **Source:** Redis
- **Invalidation:** Manual refresh

### Is My Query Cached?
Check response `source` field:
- `"source": "cache"` - Retrieved from cache
- `"source": "live"` - Fresh request

---

## Rate Limiting Details

### Standard Endpoints (`/query`, `/stock/:symbol`)
- **Window:** 15 minutes (900 seconds)
- **Limit:** 30 requests per IP
- **Algorithm:** Token bucket
- **Reset:** Every 15 minutes

### Strict Endpoints (`/ingest`)
- **Window:** 1 minute (60 seconds)
- **Limit:** 5 requests per IP
- **Purpose:** Prevent resource exhaustion

### How to Handle 429?
```javascript
// Exponential backoff example
async function retryQuery(query, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      const response = await fetch('/api/query', {
        method: 'POST',
        body: JSON.stringify({ query })
      });
      
      if (response.status === 429) {
        const delay = Math.pow(2, i) * 1000;
        console.log(`Rate limited. Retrying in ${delay}ms...`);
        await sleep(delay);
        continue;
      }
      
      return response.json();
    } catch (err) {
      console.error(err);
    }
  }
}
```

---

## Using with Postman

1. **Import Collection:**
   - Download collection.json
   - Import into Postman

2. **Set Variables:**
   - `base_url`: http://localhost:3000/api
   - `api_key`: Your API key

3. **Test Endpoints:**
   - Click "Send" on each request
   - View responses in preview

---

## Using with cURL

### Query Example
```bash
curl -v -X POST http://localhost:3000/api/query \
  -H "Content-Type: application/json" \
  -H "User-Agent: FinancialAssistant/1.0" \
  -d '{
    "query": "What is the current market sentiment for tech stocks?"
  }' \
  2>&1 | tee response.json
```

### Stock Example
```bash
curl -s http://localhost:3000/api/stock/TCS | jq '.'
```

---

## Using with JavaScript/Fetch

```javascript
// Query endpoint
const askQuery = async (query) => {
  const response = await fetch('http://localhost:3000/api/query', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query })
  });
  
  return response.json();
};

// Stock endpoint
const getStock = async (symbol) => {
  const response = await fetch(`http://localhost:3000/api/stock/${symbol}`);
  return response.json();
};

// Usage
const result = await askQuery('Compare TCS vs Infosys');
console.log(result.data.response);
```

---

## Response Time SLAs

| Scenario | Target | Typical |
|----------|--------|---------|
| Health check | < 50ms | 10-20ms |
| Cached query | < 200ms | 50-100ms |
| Live query | < 5s | 2-4s |
| Stock data | < 500ms | 100-300ms |
| Rate limited | < 50ms | 10-20ms |

---

## Troubleshooting

### "Too many requests" error
**Solution:** Wait 15 minutes for rate limit reset or increase limit in .env

### "LLM generation failed"
**Solution:** Check OpenAI API key and account balance

### "Redis connection failed"  
**Solution:** Ensure Redis is running: `redis-cli ping`

### Empty or nonsensical responses
**Solution:** Ingested data might be insufficient. Run `npm run ingest`

---

## API Versioning

Current version: **v1.0.0**

Future versions will be available at:
- `/api/v2/query`
- `/api/v2/stock/:symbol`

Old versions will be maintained for 1 year for backwards compatibility.
