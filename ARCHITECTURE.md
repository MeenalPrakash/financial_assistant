# Architecture Documentation

## System Components Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                     CLIENT LAYER                                 │
│  (Web Browser, Mobile App, CLI, External Services)              │
└────────────────────┬────────────────────────────────────────────┘
                     │ HTTP/REST
                     ↓
┌─────────────────────────────────────────────────────────────────┐
│                   EXPRESS SERVER (Node.js)                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │            Routes & Controllers                           │  │
│  │  ┌──────────┐  ┌────────┐  ┌─────────┐  ┌────────────┐  │  │
│  │  │ /health  │  │/query  │  │/stock   │  │/ingest     │  │  │
│  │  └──────────┘  └────────┘  └─────────┘  └────────────┘  │  │
│  └──────────────────────────────────────────────────────────┘  │
│                         ↑                                        │
│  ┌──────────────────────┴──────────────────────────────────┐   │
│  │           Middleware Pipeline                           │   │
│  │  ┌──────────────┐  ┌──────────────┐  ┌────────────┐   │   │
│  │  │Rate Limiter  │→ │Cache Check   │→ │Error      │   │   │
│  │  │(Token Bucket)│  │(Redis)       │  │Handler    │   │   │
│  │  └──────────────┘  └──────────────┘  └────────────┘   │   │
│  └───────────────────────────────────────────────────────┘   │
│                         ↓                                        │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │              Business Logic (Services)                   │  │
│  │  ┌──────────┐  ┌───────────┐  ┌────────┐  ┌──────────┐ │  │
│  │  │LLMService│  │Embeddings │  │Stock   │  │Cache     │ │  │
│  │  │(OpenAI)  │  │Service    │  │Service │  │Service   │ │  │
│  │  └──────────┘  └───────────┘  └────────┘  └──────────┘ │  │
│  └──────────────────────────────────────────────────────────┘  │
└──────────────────────┬──────────────────────────────────────────┘
                       │
        ┌──────────────┼──────────────┐
        ↓              ↓              ↓
   ┌─────────┐   ┌───────────┐   ┌─────────┐
   │ Redis   │   │ OpenAI    │   │Vector DB│
   │(Cache)  │   │API        │   │(FAISS)  │
   │         │   │(LLM)      │   │(Search) │
   │Port6379 │   │(Embeddings│   │(Vectors)│
   └─────────┘   └───────────┘   └─────────┘
```

---

## 1. Request Flow (Query Processing)

```
Step 1: Client sends query
    ↓
    POST /api/query
    {"query": "What is TCS dividend yield?"}
    
Step 2: Rate Limiter checks IP quota
    ├─ If exceeded → Return 429 Too Many Requests
    └─ If OK → Continue
    
Step 3: Cache Service checks Redis
    ├─ If hit → Return cached response (source: "cache")
    └─ If miss → Continue
    
Step 4: Embedding Service generates vector
    ├─ Call OpenAI Embeddings API
    ├─ Convert query to 1536-dimensional vector
    └─ Embeddings serve as semantic fingerprint
    
Step 5: Vector Similarity Search
    ├─ Query FAISS/Pinecone index
    ├─ Find top-K similar documents
    └─ Retrieve context (stock data, financial info)
    
Step 6: LLM Processing
    ├─ System prompt: "You are a financial advisor..."
    ├─ User prompt: "{context}\n\nQuestion: {query}"
    ├─ Send to OpenAI GPT-3.5-turbo
    └─ Generate contextual response
    
Step 7: Cache Result
    ├─ Store response in Redis
    ├─ Set TTL: 600 seconds (10 minutes)
    └─ Enable subsequent cache hits
    
Step 8: Return Response
    └─ {success: true, data: {...}, source: "live"}
```

---

## 2. Service Architecture

### 2.1 LLM Service
**File:** `src/services/llmService.js`

**Responsibilities:**
- Interface with OpenAI API
- Manage prompt templates
- Handle API errors and retries
- Token counting/estimation

**Flow:**
```
User Query + Context
    ↓
Format Prompt (system + user messages)
    ↓
Call OpenAI API
    ↓
Parse Response
    ↓
Return Generated Text
```

**Configuration:**
- Model: `gpt-3.5-turbo`
- Temperature: `0.7` (balance between creativity and accuracy)
- Max tokens: `500` (response length limit)

### 2.2 Embedding Service
**File:** `src/services/embeddingService.js`

**Responsibilities:**
- Generate text embeddings
- Batch embedding operations
- Cache embeddings

**Flow:**
```
Text Input
    ↓
Call OpenAI text-embedding-3-small
    ↓
Output: 384-dimensional vector
    ↓
Store in Vector DB
```

**Why Embeddings?**
- Convert text to numerical vectors
- Enable semantic similarity search
- Find contextually relevant documents
- Example: "dividend yield" ≈ "distribution to shareholders"

### 2.3 Cache Service
**File:** `src/services/cacheService.js`

**Responsibilities:**
- Get/set/delete cache entries
- Manage TTL (time-to-live)
- Handle cache misses gracefully
- Generate cache keys

**Cache Keys Pattern:**
```
query:{hashed_query_text}
stock:{symbol}
vector:{document_id}
```

**Benefits:**
- Reduces OpenAI API calls (cost savings)
- Faster response times (50-200ms vs 2-5s)
- Reduce server load
- Improve user experience

### 2.4 Stock Service
**File:** `src/services/stockService.js`

**Responsibilities:**
- Fetch real-time stock data
- Compare multiple stocks
- Get historical data
- Format stock information

**Data Points:**
- Current price
- Market cap
- P/E ratio
- Dividend yield
- 52-week high/low
- Volume and market trends

**Integration Points:**
- Alpha Vantage API
- IEX Cloud
- Finnhub
- (Or manual data feeds)

---

## 3. Middleware Architecture

### 3.1 Rate Limiter
**File:** `src/middlewares/rateLimiter.js`

**Algorithm:** Token Bucket

```
User IP: 192.168.1.1
├─ Tokens available: 30 (default)
├─ Refill rate: 30 tokens / 900 seconds (15 min)
├─ Request uses: 1 token
├─ If tokens > 0: Allow request
└─ If tokens = 0: Return 429
```

**Endpoints:**
- Standard: 30 requests per 15 minutes
- Strict: 5 requests per 1 minute (for /ingest)

**Configuration:**
```env
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=30
```

### 3.2 Error Handler
**File:** `src/middlewares/errorHandler.js`

**Error Handling Strategy:**
```
Request
    ↓
Error occurs
    ↓
Caught by try-catch / next(error)
    ↓
Error Handler Middleware
├─ Log error details (timestamp, method, URL, stack)
├─ Sanitize error message (no secrets)
├─ Set appropriate HTTP status code
└─ Return structured error response
```

**Error Response Format:**
```json
{
  "success": false,
  "message": "Descriptive error message",
  "timestamp": "2026-03-28T10:30:00.000Z"
}
```

---

## 4. Database & Storage

### 4.1 Redis (Caching)
**Purpose:** Fast in-memory cache

**Data Stored:**
- Query responses (10-min TTL)
- Stock data (5-min TTL)
- Embeddings metadata (30-day TTL)
- Session data

**Connection Pool:**
```javascript
// src/config/db.js
const client = redis.createClient({
  host: 'localhost',
  port: 6379,
  retry_strategy: exponentialBackoff
});
```

### 4.2 Vector Database (FAISS or Pinecone)
**Purpose:** Semantic search on financial documents

**Data Structure:**
```
Document {
  id: "tcs-overview",
  symbol: "TCS",
  title: "TCS Company Overview",
  content: "Tata Consultancy Services...",
  embedding: [0.123, 0.456, ...], // 1536 dimensions
  metadata: { source: "wiki", date: "2026-03" }
}
```

**Query Process:**
```
User Query: "TCS performance"
    ↓
Generate embedding
    ↓
Similarity search (cosine distance)
    ↓
Return top-5 similar documents
    ↓
Extract text as context
```

---

## 5. Security Architecture

### 5.1 Authentication & Authorization
**Current:** Public API (no auth)
**Recommended Production:**
- API Key authentication
- JWT tokens
- Role-based access control (RBAC)

### 5.2 Data Protection
**In Transit:**
- HTTPS/TLS 1.3
- Helmet.js security headers

**At Rest:**
- Redis password protection
- Environment variable encryption
- Secrets management (AWS Secrets Manager, Vault)

### 5.3 API Protection
- Rate limiting (prevent abuse)
- Input validation
- CORS policy
- SQL injection prevention (N/A - no SQL)
- XSS prevention

---

## 6. Performance Optimization

### 6.1 Caching Layers
```
Request
    ↓
Layer 1: HTTP Cache Headers
    ↓
Layer 2: Redis Cache (10 min TTL)
    ↓
Layer 3: LLM Response Generation
    ↓
Layer 4: Response
```

### 6.2 Asynchronous Processing
```javascript
// Non-blocking operations
await Promise.all([
  embeddingService.generateEmbedding(query),
  cacheService.get(key),
  stockService.getStockSummary(symbol)
]);
```

### 6.3 Connection Pooling
- Redis: Connection pooling (built-in)
- OpenAI: HTTP Keep-Alive
- Vector DB: Connection management

### 6.4 Response Time Targets
| Operation | Target | Method |
|-----------|--------|--------|
| Cache hit | < 200ms | In-memory Redis |
| Stock API | < 500ms | Batch requests |
| LLM call | 2-5s | Parallel execution |
| Embedding | < 1s | API cache |
| Total (live) | < 6s | Optimization |

---

## 7. Scalability Design

### 7.1 Horizontal Scaling
```
Load Balancer
    ├─ Server 1 (Node.js)
    ├─ Server 2 (Node.js)
    └─ Server 3 (Node.js)
    
    ↓ (Shared)
    
Shared Redis Cluster
Shared Vector DB
Shared OpenAI API Account
```

### 7.2 Auto-Scaling Policy
**AWS Example:**
```
CPU > 70% → Add instance
Memory > 80% → Alert
Requests > 1000/min → Scale up
```

### 7.3 Database Scaling
- Redis: Master-replica replication
- Vector DB: Sharding by symbol/category
- OpenAI: Handle rate limiting with backoff

---

## 8. Monitoring & Observability

### 8.1 Metrics to Track
```javascript
dogstatsd.increment('financial.assistant.query', 1, {
  status: 'success',
  source: 'cache',
  duration_ms: responseTime
});
```

**Key Metrics:**
- Query count & success rate
- Response time (p50, p95, p99)
- Cache hit rate
- Error rate by type
- API quota usage

### 8.2 Logging Strategy
```javascript
logger.info('Query processed', {
  query_hash: md5(query),
  response_time: duration,
  cache_hit: isCached,
  tokens_used: estimateTokens(response),
  user_ip: req.ip
});
```

### 8.3 Alerting
- High error rate (> 5%)
- Slow responses (> 10s)
- Cache failures
- API quota exceeded

---

## 9. Deployment Architecture

### 9.1 Development
```
Developer Laptop
├─ Node.js server (localhost:3000)
├─ Redis (localhost:6379)
└─ OpenAI API (credentials in .env)
```

### 9.2 Production (AWS)
```
AWS VPC
├─ Application Layer
│  ├─ Elastic Beanstalk (Auto-scaling)
│  ├─ Load Balancer (ALB)
│  └─ CloudFront CDN
├─ Cache Layer
│  └─ ElastiCache (Redis Cluster)
├─ Database Layer
│  └─ Vector DB (Pinecone / Self-hosted)
└─ Monitoring
   ├─ CloudWatch
   ├─ X-Ray (tracing)
   └─ SNS (alerts)
```

---

## 10. Technology Decisions

### Why These Tech Choices?

| Component | Choice | Why |
|-----------|--------|-----|
| **Runtime** | Node.js | Fast, event-driven, JavaScript |
| **Framework** | Express.js | Lightweight, flexible, industry-standard |
| **LLM** | OpenAI | Best performance, reliable API |
| **Cache** | Redis | Fast, reliable, supports TTL |
| **Vector DB** | FAISS/Pinecone | Semantic search, scalable |
| **Rate Limiting** | Token bucket | Fair, configurable, proven |
| **Testing** | Jest | Fast, good coverage reporting |

---

## 11. Future Architecture Enhancements

### Phase 2: Advanced Features
- [ ] GraphQL API (alongside REST)
- [ ] WebSocket for real-time updates
- [ ] Message queue (RabbitMQ/SQS) for async jobs
- [ ] Search ranking optimization (LTR)
- [ ] A/B testing framework

### Phase 3: Enterprise
- [ ] Multi-tenancy support
- [ ] Advanced RBAC
- [ ] Audit logging
- [ ] Compliance (SOC2, GDPR)
- [ ] Custom vector embeddings

### Phase 4: Advanced AI
- [ ] Fine-tuned models for finance
- [ ] Multi-step reasoning
- [ ] Image analysis (charts)
- [ ] Multi-language support

---

## 12. Disaster Recovery

### Backup Strategy
```
Production DB Backups
├─ Hourly snapshots (kept 7 days)
├─ Daily snapshots (kept 30 days)
└─ Weekly archives (kept 90 days)
```

### Recovery Procedures
**Scenario:** Redis crash
```
1. Detect Redis unavailable (health check fails)
2. Switch to replica instance (< 1 min)
3. Trigger automatic failover
4. Notify team (SNS alert)
5. Server degrades gracefully (no cache)
```

---

**Architecture Last Updated:** 2026-03-28
**Version:** 1.0.0
**Owner:** Platform Team
