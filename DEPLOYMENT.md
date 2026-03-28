# Deployment Guide

Comprehensive guide to deploy Financial Assistant to production.

## Pre-Deployment Checklist

- [ ] All tests passing (`npm test`)
- [ ] Linting clean (`npm run lint`)
- [ ] Environment variables configured
- [ ] Redis instance available
- [ ] OpenAI API account active and funded
- [ ] HTTPS certificate obtained
- [ ] Database backups configured
- [ ] Monitoring setup complete
- [ ] Security audit passed

---

## 1. Deploy to Render (Recommended)

### Why Render?
- Simple GitHub integration
- Built-in SSL certificate
- Easy scaling
- Free tier available (with limitations)

### Steps

1. **Create Render Account**
   - Go to https://render.com
   - Sign up with GitHub

2. **Connect GitHub Repository**
   - New → Web Service
   - Select your financial-assistant repository
   - Connect

3. **Configure Environment**
   ```
   Name: financial-assistant-prod
   Environment: Node
   Build Command: npm install
   Start Command: npm start
   Instance Type: Starter ($10/month)
   ```

4. **Add Environment Variables**
   - In Render dashboard → Environment
   - Add all variables from .env:
     ```
     OPENAI_API_KEY=sk-...
     REDIS_HOST=your-redis-host
     REDIS_PORT=6379
     NODE_ENV=production
     PORT=3000
     ```

5. **Deploy**
   ```bash
   # Push to GitHub
   git push origin main
   
   # Render automatically deploys
   # Monitor at https://dashboard.render.com
   ```

6. **Verify Deployment**
   ```bash
   curl https://your-app-name.onrender.com/health
   ```

---

## 2. Deploy to AWS Elastic Beanstalk

### Why AWS?
- Enterprise-grade infrastructure
- Auto-scaling
- Integration with other AWS services
- High availability

### Prerequisites
```bash
# Install AWS CLI
brew install awscli

# Install EB CLI
pip install awsebcli

# Configure AWS credentials
aws configure
```

### Steps

1. **Initialize Elastic Beanstalk**
   ```bash
   cd financial-assistant
   eb init -p "Node.js 18 running on 64bit Amazon Linux 2" \
           -r us-east-1 \
           -a financial-assistant
   ```

2. **Create Environment**
   ```bash
   eb create financial-assistant-prod \
      --instance-type t3.small \
      --envvars OPENAI_API_KEY=sk-...,REDIS_HOST=redis-host
   ```

3. **Deploy Application**
   ```bash
   eb deploy
   ```

4. **Monitor Health**
   ```bash
   eb health --refresh
   eb logs
   ```

5. **Scale Auto-Scaling**
   ```bash
   eb scale 5  # Scale to 5 instances
   ```

### AWS Infrastructure Setup

1. **Create Redis Cluster (ElastiCache)**
   ```bash
   # AWS Console → ElastiCache → Create Cluster
   - Engine: Redis
   - Node type: cache.t3.micro
   - Number of nodes: 2 (multi-AZ)
   - Auto-backup: 7 days
   ```

2. **Create Application Load Balancer**
   ```bash
   # AWS Console → EC2 → Load Balancers
   - Type: Application Load Balancer
   - Scheme: Internet-facing
   - Protocol: HTTPS (with SSL)
   ```

3. **Configure Auto-Scaling**
   ```bash
   # Target tracking: CPU 70%, Memory 80%
   # Min instances: 2
   # Max instances: 10
   ```

---

## 3. Deploy to Railway.app

### Why Railway?
- Simple Docker-based deployment
- Per-minute billing
- SQL/Redis support built-in
- GitHub integration

### Steps

1. **Create Account**
   - Go to https://railway.app
   - Sign up with GitHub

2. **Create New Project**
   - New Project → GitHub Repo

3. **Add Services**
   - Select your repository
   - Railway auto-detects Node.js
   - Add Redis from Railway catalog

4. **Configure Environment**
   ```bash
   OPENAI_API_KEY=sk-...
   NODE_ENV=production
   PORT=$PORT  # Railway injects PORT
   ```

5. **Deploy**
   - Push to main branch
   - Railway auto-deploys
   - Monitor in dashboard

---

## 4. Docker Containerization

### Create Dockerfile

```dockerfile
# Dockerfile
FROM node:18-alpine

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci --only=production

# Copy application
COPY . .

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/health', (r) => {if (r.statusCode !== 200) throw new Error(r.statusCode)})"

# Start application
CMD ["npm", "start"]
```

### Build and Deploy

```bash
# Build image
docker build -t financial-assistant:1.0.0 .

# Tag for registry
docker tag financial-assistant:1.0.0 \
  your-registry/financial-assistant:1.0.0

# Push to registry
docker push your-registry/financial-assistant:1.0.0

# Run container
docker run -p 3000:3000 \
  -e OPENAI_API_KEY=sk-... \
  -e REDIS_HOST=redis \
  financial-assistant:1.0.0
```

### Docker Compose (Local Testing)

```yaml
# docker-compose.yml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - OPENAI_API_KEY=${OPENAI_API_KEY}
      - REDIS_HOST=redis
      - NODE_ENV=production
    depends_on:
      - redis

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data

volumes:
  redis_data:
```

```bash
docker-compose up
```

---

## 5. Kubernetes Deployment

### Create Kubernetes Manifests

```yaml
# k8s/deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: financial-assistant
spec:
  replicas: 3
  selector:
    matchLabels:
      app: financial-assistant
  template:
    metadata:
      labels:
        app: financial-assistant
    spec:
      containers:
      - name: app
        image: your-registry/financial-assistant:1.0.0
        ports:
        - containerPort: 3000
        env:
        - name: OPENAI_API_KEY
          valueFrom:
            secretKeyRef:
              name: app-secrets
              key: openai-key
        - name: REDIS_HOST
          value: redis-service
        resources:
          requests:
            cpu: "100m"
            memory: "128Mi"
          limits:
            cpu: "500m"
            memory: "512Mi"
        livenessProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 10
          periodSeconds: 30
```

### Deploy to Kubernetes

```bash
# Create namespace
kubectl create namespace financial-assistant

# Create secrets
kubectl create secret generic app-secrets \
  --from-literal=openai-key=sk-... \
  -n financial-assistant

# Deploy
kubectl apply -f k8s/ -n financial-assistant

# Monitor
kubectl get pods -n financial-assistant
kubectl logs -f deployment/financial-assistant -n financial-assistant
```

---

## 6. Monitoring & Logging

### Setup CloudWatch (AWS)

```javascript
// src/monitoring/cloudwatch.js
const AWS = require('aws-sdk');

const cloudwatch = new AWS.CloudWatch();

const logMetric = async (metricName, value) => {
  await cloudwatch.putMetricData({
    Namespace: 'FinancialAssistant',
    MetricData: [{
      MetricName: metricName,
      Value: value,
      Unit: 'Count',
      Timestamp: new Date()
    }]
  }).promise();
};

module.exports = { logMetric };
```

### Setup DataDog

```javascript
// src/monitoring/datadog.js
const StatsD = require('node-dogstatsd').StatsD;

const dogstatsd = new StatsD();

const trackEvent = (event, tags = {}) => {
  dogstatsd.increment('financial.assistant.event', 1, {
    event_type: event,
    ...tags
  });
};

module.exports = { trackEvent };
```

---

## 7. Performance Optimization

### Enable Compression
```javascript
// src/server.js
const compression = require('compression');
app.use(compression());
```

### Setup CDN (CloudFlare)
- Email/DNS setup: 5-10 min
- SSL: Automatic
- Caching rules: Configure in dashboard

### Database Connection Pooling
```javascript
// Existing Redis client handles this
// For SQL (if added): use connection pools
```

---

## 8. SSL/TLS Certificate

### Option 1: Let's Encrypt (Free)
```bash
# Using AWS ACM (recommended for AWS)
# AWS Console → ACM → Request Certificate
# Add domain: your-domain.com
# Validate via DNS/Email
# Auto-renews
```

### Option 2: Self-Signed (Testing Only)
```bash
openssl req -x509 -newkey rsa:4096 -nodes \
  -out cert.pem -keyout key.pem -days 365
```

### Enable HTTPS in Application
```javascript
const https = require('https');
const fs = require('fs');

const options = {
  key: fs.readFileSync('key.pem'),
  cert: fs.readFileSync('cert.pem')
};

https.createServer(options, app).listen(443);
```

---

## 9. Post-Deployment Checklist

- [ ] Health check endpoint responding
- [ ] All environment variables set
- [ ] Redis connection active
- [ ] OpenAI API working
- [ ] Rate limiting functional
- [ ] Logging active
- [ ] Monitoring alerts configured
- [ ] Backups scheduled
- [ ] SSL certificate valid
- [ ] Performance metrics baseline established

---

## 10. Troubleshooting

### Application won't start
```bash
# Check logs
npm start  # See errors locally

# Check environment variables
echo $OPENAI_API_KEY
echo $REDIS_HOST

# Verify Redis connectivity
redis-cli -h $REDIS_HOST ping  # Should return PONG
```

### High latency
```bash
# Profile application
NODE_OPTIONS="--prof" npm start

# Convert profile
node --prof-process isolate-*.log > profile.txt

# Check slow requests in logs
grep "slow" logs/app.log
```

### Out of memory
```bash
# Increase memory limit
NODE_OPTIONS="--max-old-space-size=2048" npm start

# Monitor memory usage
pm2 monit
```

---

## 11. Rollback Procedure

### If deployment fails:

**Render:**
```bash
# Dashboard → Select deployment → Rollback
```

**AWS:**
```bash
eb abort  # Abort current deployment
eb deploy --version previous-version-label
```

**Docker:**
```bash
docker pull your-registry/financial-assistant:previous-tag
docker run -d your-registry/financial-assistant:previous-tag
```

---

## 12. Cost Estimation

| Service | Provider | Price/Month | Notes |
|---------|----------|------------|-------|
| Server | Render | $10 | Starter tier |
| Redis | AWS ElastiCache | $15 | t3.micro |
| OpenAI API | OpenAI | Variable | ~$500 for 1M queries |
| **Total** | | ~$525+ | Scales with usage |

---

## Recommended Production Setup

1. **Web Server:** AWS Elastic Beanstalk (or Render for simplicity)
2. **Cache:** Redis on ElastiCache
3. **LLM:** OpenAI API
4. **Monitoring:** CloudWatch or DataDog
5. **CDN:** CloudFlare
6. **SSL:** AWS ACM (free, auto-renew)

---

**Deployment Complete! 🚀**
