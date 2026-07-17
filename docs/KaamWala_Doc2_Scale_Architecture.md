# KaamWala — Future Scale Architecture

## Document 2 of 2: From MVP to Millions

**Perspective:** CTO + Principal Architect — Seed to Series A and beyond
**Precondition:** The MVP has validated product-market fit. We have real traction.
**Scale target:** 1 million+ registered users, 100,000+ jobs/month, 5 cities, 50,000+ workers
**Version:** 1.0 — June 2026

---

> **CTO's note on premature scaling:**
>
> This document describes architecture for a future state. The critical mistake is reading this document and implementing it all now. Every piece of infrastructure here has a concrete trigger — a metric or event that justifies the complexity and cost. Before each section, I state that trigger explicitly.
>
> A startup that adopts Kafka before it has 10,000 jobs/month is a startup that will run out of money debugging Kafka consumer lag instead of acquiring customers.
>
> Read this document as a roadmap, not a shopping list.

---

## Table of Contents

1. The Migration Mental Model — How MVP Becomes Scale
2. When to Break the Monolith (Service Decomposition)
3. Event-Driven Architecture & Kafka
4. Caching Strategy at Scale
5. Search Architecture
6. Geospatial Architecture
7. AI Recommendation & Matching System
8. Fraud Detection Architecture
9. Analytics & Data Warehousing
10. Observability at Scale
11. Multi-Region Deployment
12. Disaster Recovery
13. Security Architecture (Enterprise Grade)
14. Organizational Scaling — Engineering Teams
15. Full Technology Stack Evolution
16. Cost Model at Scale
17. The Migration Playbook

---

## 1. The Migration Mental Model

The MVP architecture is a well-structured monolith. The future architecture is a distributed system. These are not opposites — one evolves into the other along a specific path driven by specific problems.

### The Three Problems That Drive Decomposition

**Problem 1: Deployment coupling**
When the payment team wants to deploy a payout change and the chat team has a half-finished feature in the same codebase, they block each other. Once you have 4+ engineers, deployment coupling becomes the #1 productivity killer.
_Trigger: > 4 engineers actively committing to the monolith._

**Problem 2: Scale coupling**
The matching service needs to run complex geospatial queries that are CPU-intensive. Running these on the same process as the chat service means a slow matching query can starve chat threads.
_Trigger: Different services have clearly different scaling needs._

**Problem 3: Technology coupling**
The AI matching engine is better written in Python (ML ecosystem). The real-time notification service benefits from Go (goroutines for concurrency). The monolith forces one language choice.
_Trigger: A specific service has performance or ecosystem requirements that the monolith language cannot satisfy._

### The Strangler Fig Pattern

We do not rewrite the monolith. We strangle it — extract services one by one, routing traffic through an API gateway that splits between monolith and new services. The monolith handles everything it still handles, while new services handle their sliced-off domains.

```
Today (MVP):              Phase 2:                  Phase 3:

[All traffic]            [All traffic]              [All traffic]
     │                        │                          │
     ▼                        ▼                          ▼
[Monolith]              [API Gateway]              [API Gateway]
                             │                          │
                    ┌────────┼────────┐         ┌───────┼──────────┐
                    │        │        │         │       │          │
                [Monolith] [Matching] [Notif]  [Auth] [Jobs]    [Pay]
                            Service   Service         [Match] [Chat]
                                                      [Notif] [Review]
```

---

## 2. Service Decomposition

### Decomposition Order (Priority Matters)

**Extract order is determined by: independence, pain level, and risk.**

#### Service 1: Notification Service (Month 10-12)

_Extract first because: it's stateless, it has clear boundaries, and the monolith's BullMQ queue is getting complex._

**Why this service:**

- Notifications are triggered by many different domains (jobs, payments, reviews, chat)
- They need different scaling (burst traffic when 100 jobs close simultaneously)
- They need multilingual support that's growing in complexity
- Stateless — easy to extract without data migration

**Technology: Node.js + TypeScript** (same as monolith — easy move)
**Communication: Consumes events from Kafka** (replacing the BullMQ trigger)
**Scaling: Horizontal, stateless, 2-10 instances**

```
Internal: src/modules/notifications/ (monolith)
          ↓ Extract to:
External: github.com/kaamwala/notification-service
          - Kafka consumer: job.*, payment.*, review.* events
          - FCM, SMS, WhatsApp dispatch
          - Template engine (Redis-cached templates)
          - Delivery tracking
```

#### Service 2: Matching Service (Month 14-16)

_Extract when: matching logic becomes complex enough to need a separate team and separate deployment._

**Why this service:**

- Geospatial queries at scale need PostGIS + specialized indexing
- In Phase 2, matching uses ML — Python ecosystem needed
- High CPU when running inference — isolated scaling needed
- Eventually runs continuously (streaming matches as jobs are posted)

**Technology: Python + FastAPI** (you know Python — use it here for ML)
**Data: Read replica of PostgreSQL + Redis for hot worker locations**
**Communication: Publishes `match.suggested` events to Kafka**

#### Service 3: Payment Service (Month 16-18)

_Extract when: payment logic complexity grows (BNPL, subscriptions, worker advances) and you want financial isolation._

**Why this service:**

- Financial audit requirements — isolated service = isolated audit scope
- High compliance requirements — easier to lock down one service
- Separate team can own the full payment lifecycle
- Razorpay, RBI compliance, GST integration all in one place

**Technology: Go** (you know Go — use it here for performance and correctness)
**Why Go for payments:** Strong typing, explicit error handling, no garbage collection pauses, excellent concurrency for webhook processing.

#### Service 4: Auth Service (Month 18-20)

_Extract when: Auth is used by 8+ services and central management is needed._

**Technology: Node.js** (stateless JWT — simple extraction)

#### Services 5-N: Domain Services

After Payment, the remaining domains follow in order of team growth:

- **Job Service** (core domain, largest service)
- **Worker Service** (profile, KYC, portfolio)
- **Review Service** (NLP integration)
- **Chat Service** (real-time, needs special scaling)

### API Gateway

Once you have 3+ services, you need an API gateway. The mobile apps should never know about individual service URLs — they talk to one gateway.

**Tool: AWS API Gateway + Lambda Authorizer, OR Kong Gateway**

_Decision: Use **Kong Gateway** deployed on EKS._

**Why Kong over AWS API Gateway:**

- AWS API Gateway costs $3.50/million requests — at 1 million requests/day, that's ~$100/month just for the gateway
- Kong runs on your existing EKS cluster — marginal cost
- Kong has better WebSocket support (needed for chat)
- Kong's plugin ecosystem: rate limiting, auth, logging, circuit breakers — all pre-built

**Why not AWS ALB with path-based routing:** Works for simple cases. Lacks auth delegation, rate limiting, request transformation. Fine for MVP. Not fine for 10 services.

```yaml
# Kong declarative config example
_format_version: "3.0"

services:
  - name: job-service
    url: http://job-service.kaamwala.svc.cluster.local:3000
    routes:
      - name: jobs-routes
        paths: ["/v1/jobs", "/v1/workers/jobs"]
        methods: ["GET", "POST", "PATCH", "DELETE"]

  - name: matching-service
    url: http://matching-service.kaamwala.svc.cluster.local:8000
    routes:
      - name: matching-routes
        paths: ["/v1/workers/feed"]
        methods: ["GET"]

plugins:
  - name: jwt # Auth on all routes
  - name: rate-limiting
    config:
      minute: 100
      policy: redis
  - name: correlation-id # X-Request-ID for distributed tracing
```

---

## 3. Event-Driven Architecture & Kafka

### When Kafka Becomes Necessary

**Trigger:** You have 3+ services that need to react to the same events, AND you have more than 100,000 jobs/month (roughly 3,000+ events/day).

**Before that trigger:** Use BullMQ (Redis-backed) point-to-point queues between services. BullMQ handles 100,000 jobs/day easily. Don't introduce Kafka before you have to.

### Why Kafka (and not alternatives)

**Alternatives considered:**

| Option                 | Rejected reason                                                                                                                     |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| BullMQ / Redis Streams | Good up to ~10M msgs/day, but no consumer groups that replay from offset, no long-term retention, harder multi-consumer fan-out     |
| AWS SQS                | Good for point-to-point, but fan-out requires SNS + multiple SQS queues — messy at scale. No replay capability                      |
| RabbitMQ               | Good broker, but poor durability guarantees and hard to replay events (needed for fraud detection, analytics)                       |
| AWS EventBridge        | Good for sparse events, expensive for high-throughput, 256KB event size limit                                                       |
| **Kafka**              | Retained history (replay), consumer groups, exactly-once semantics, horizontal scaling, 99.99% durability — the right tool at scale |

**MSK (Managed Kafka on AWS) vs self-hosted:**
Use MSK. Self-hosted Kafka is a full-time DevOps job. MSK handles broker management, replication, scaling, and upgrades. At Phase 2 scale, MSK costs ~$400/month for a 3-broker cluster — absolutely worth it versus one engineer-month of Kafka ops.

### Event Taxonomy

```
Domain: jobs
  job.created          { job_id, customer_id, category, locality, lat, lng }
  job.bid_received     { job_id, bid_id, worker_id, amount }
  job.matched          { job_id, worker_id, customer_id, bid_id, amount }
  job.started          { job_id, worker_id }
  job.completed        { job_id, worker_id, customer_id, amount }
  job.disputed         { job_id, raised_by, reason }
  job.expired          { job_id }
  job.cancelled        { job_id, reason }

Domain: payments
  payment.order_created  { payment_id, job_id, razorpay_order_id, amount }
  payment.captured       { payment_id, job_id, amount }
  payment.payout_queued  { payment_id, worker_id, amount }
  payment.paid_out       { payment_id, worker_id, amount, transfer_id }
  payment.refunded       { payment_id, amount, reason }

Domain: workers
  worker.registered      { worker_id, phone, city }
  worker.kyc_submitted   { worker_id }
  worker.kyc_approved    { worker_id, categories }
  worker.kyc_rejected    { worker_id, reason }
  worker.suspended       { worker_id, reason, duration }
  worker.location_updated { worker_id, lat, lng, timestamp }  -- Phase 3

Domain: reviews
  review.submitted     { review_id, job_id, reviewer_role, rating, has_photo }
  review.both_submitted { job_id, customer_rating, worker_rating }

Domain: fraud
  fraud.alert          { entity_id, entity_type, signal, confidence_score }
```

### Consumer Groups

```
Topic: job.completed
  Consumer group: notification-service → sends "payment confirmed" push to customer + worker
  Consumer group: payment-service      → initiates payout sequence
  Consumer group: review-service       → opens review window, schedules reminder
  Consumer group: analytics-service    → increments job completion counter
  Consumer group: fraud-service        → checks for suspicious completion patterns
  Consumer group: worker-metrics       → updates worker.total_jobs_completed
```

**This fan-out pattern is impossible to do cleanly with BullMQ.** One event, 6 independent consumers, each at their own pace. This is exactly what Kafka is for.

### Kafka Topics Configuration

```
Topic                    | Partitions | Retention | Replication
job.*                    | 12         | 30 days   | 3
payment.*                | 6          | 90 days   | 3 (financial audit)
worker.*                 | 12         | 30 days   | 3
review.*                 | 6          | 30 days   | 3
fraud.*                  | 6          | 14 days   | 3
worker.location_updated  | 24         | 1 day     | 3 (high volume)
```

**Partition count:** 12 for high-volume topics means up to 12 parallel consumers. Each partition is a sequential log — a consumer reads one partition. More partitions = more parallelism but more overhead. 12 is a pragmatic middle ground for 1 million jobs/month.

---

## 4. Caching Strategy at Scale

### MVP caching was minimal. At scale, caching is a competitive advantage.

### Cache Architecture: Two Tiers

```
┌──────────────────────────────────────────────────┐
│                Application Layer                  │
│                                                   │
│  L1: In-process cache (node-cache / go-cache)    │
│      TTL: 10-30 seconds                           │
│      Size: ~100MB per instance                    │
│      Eviction: LRU                                │
│      Holds: category list, config values,         │
│             frequently-read worker profiles       │
└─────────────────────┬────────────────────────────┘
                      │ cache miss
┌─────────────────────▼────────────────────────────┐
│  L2: Redis Cluster (ElastiCache)                  │
│      TTL: 1-60 minutes                            │
│      Size: 10-50GB                                │
│      Holds: worker profiles, job status,          │
│             rate limits, sessions, BullMQ         │
└─────────────────────┬────────────────────────────┘
                      │ cache miss
┌─────────────────────▼────────────────────────────┐
│  Database (PostgreSQL primary or read replica)    │
└──────────────────────────────────────────────────┘
```

### Redis Cluster vs Single Node

**Trigger:** Switch to Redis Cluster when:

- Single node memory exceeds 10GB
- You need >100,000 operations/second
- You cannot tolerate Redis downtime (no failover on single node)

**ElastiCache for Redis with cluster mode:** Start with `cache.r7g.large` (13GB) in cluster mode with 3 shards + 1 replica each. This gives 39GB total, 3-way read scaling, automatic failover. ~$600/month.

### Cache Invalidation Strategy

**The hardest problem in computer science, for real.**

**Strategy: Write-through for critical data, TTL for tolerable staleness**

```typescript
// Worker profile — high read, low write
// Write-through: update cache on every write
async updateWorkerProfile(workerId: string, data: Partial<Worker>) {
  const updated = await this.workerRepo.update(workerId, data);
  // Invalidate cache immediately — don't let stale data persist
  await this.redis.del(`worker:profile:${workerId}`);
  return updated;
}

async getWorkerProfile(workerId: string) {
  const cached = await this.redis.get(`worker:profile:${workerId}`);
  if (cached) return JSON.parse(cached);

  const worker = await this.workerRepo.findOneWithRelations(workerId);
  // Cache for 5 minutes — tolerate slight staleness on reads
  await this.redis.setex(`worker:profile:${workerId}`, 300, JSON.stringify(worker));
  return worker;
}

// Job status — must never be stale
// No caching for job status — always read from DB
// Job status queries are indexed and fast (<5ms)
async getJobStatus(jobId: string): Promise<JobStatus> {
  const { status } = await this.jobRepo.findOne({
    select: ['status'],
    where: { id: jobId }
  });
  return status;  // Direct DB read, no cache
}
```

### What to Cache (Priority List)

| Data                           | Cache TTL          | Reason                                            |
| ------------------------------ | ------------------ | ------------------------------------------------- |
| Worker public profiles         | 5 minutes          | High read frequency, slow to compute (many joins) |
| Category list                  | 60 minutes         | Rarely changes, read on every app open            |
| App config (feature flags)     | 5 minutes          | Dynamic but not real-time                         |
| Worker job feed                | 30 seconds         | Frequently refreshed, expensive geospatial query  |
| Rate limit counters            | 1 minute           | Redis-native, must be atomic                      |
| OTP codes                      | 10 minutes         | Must expire precisely                             |
| JWT blacklist                  | Until token expiry | Must be consistent                                |
| Search results (worker browse) | 60 seconds         | Can tolerate slight staleness                     |

### What NOT to Cache

| Data            | Reason                                        |
| --------------- | --------------------------------------------- |
| Job status      | Must be real-time — state machine correctness |
| Payment status  | Financial data — must be authoritative        |
| Escrow state    | Cannot be stale — two users interact          |
| Active disputes | Always read fresh                             |

---

## 5. Search Architecture

### MVP: PostgreSQL Full-Text Search

PostgreSQL's `tsvector` and `@@ tsquery` handle full-text search for:

- Worker search by name, bio, specialization
- Job description search

This works up to approximately 500,000 rows. Beyond that, query times degrade.

### Phase 2: Elasticsearch

**Trigger:** Switch to Elasticsearch when:

- Worker count exceeds 50,000, OR
- Search response times exceed 200ms, OR
- You need faceted search (filter by category + rating + price simultaneously with count-per-facet)

**Deployment:** AWS OpenSearch Service (managed Elasticsearch). Do not self-host Elasticsearch — it requires dedicated ops.

**Why Elasticsearch over alternatives:**

- **Algolia** — Excellent DX, expensive at scale ($1.00 per 1,000 search requests). At 1 million searches/month = $1,000/month just for search. Rejected.
- **Typesense** — Good alternative, lower cost, but smaller community and fewer India-specific features.
- **PostgreSQL FTS** — Limited to basic full-text. Cannot do faceted search, geo-search, typo tolerance.
- **Elasticsearch/OpenSearch** — Industry standard, excellent geo-search support (our most important feature), rich faceting, cheap on AWS.

### Worker Search Index

```json
{
  "mappings": {
    "properties": {
      "worker_id": { "type": "keyword" },
      "name": {
        "type": "text",
        "analyzer": "standard",
        "fields": { "keyword": { "type": "keyword" } }
      },
      "bio": { "type": "text", "analyzer": "standard" },
      "categories": { "type": "keyword" },
      "location": { "type": "geo_point" },
      "city": { "type": "keyword" },
      "pincode": { "type": "keyword" },
      "avg_rating": { "type": "float" },
      "total_jobs_completed": { "type": "integer" },
      "min_hourly_rate": { "type": "float" },
      "max_hourly_rate": { "type": "float" },
      "is_available": { "type": "boolean" },
      "kyc_status": { "type": "keyword" },
      "specialization_tags": { "type": "keyword" },
      "response_rate": { "type": "float" },
      "last_active_at": { "type": "date" }
    }
  }
}
```

### Search Query with Geo-Filter

```json
{
  "query": {
    "bool": {
      "must": [
        { "term": { "categories": "plumbing" } },
        { "term": { "is_available": true } },
        { "term": { "kyc_status": "approved" } }
      ],
      "filter": {
        "geo_distance": {
          "distance": "10km",
          "location": { "lat": 17.4611, "lon": 78.3742 }
        }
      },
      "should": [
        { "range": { "avg_rating": { "gte": 4.0, "boost": 2.0 } } },
        { "range": { "total_jobs_completed": { "gte": 10, "boost": 1.5 } } }
      ]
    }
  },
  "sort": [
    { "_score": { "order": "desc" } },
    { "avg_rating": { "order": "desc" } },
    {
      "_geo_distance": {
        "location": { "lat": 17.4611, "lon": 78.3742 },
        "order": "asc",
        "unit": "km"
      }
    }
  ],
  "aggs": {
    "rating_ranges": {
      "range": {
        "field": "avg_rating",
        "ranges": [
          { "key": "4.5+", "from": 4.5 },
          { "key": "4.0-4.5", "from": 4.0, "to": 4.5 },
          { "key": "below-4.0", "to": 4.0 }
        ]
      }
    },
    "price_stats": {
      "stats": { "field": "min_hourly_rate" }
    }
  }
}
```

### Keeping ES in Sync with PostgreSQL

**Strategy: Kafka Consumer**

When a worker profile changes (from the worker-service):

1. Database write happens (PostgreSQL)
2. `worker.profile_updated` event published to Kafka
3. `search-sync-service` consumes the event
4. Fetches full worker profile from DB
5. Updates Elasticsearch document

This is eventually consistent (seconds, not real-time). For search, this is acceptable — a rating update appearing in search results with a 10-second delay is fine.

**Alternative: Debezium (CDC — Change Data Capture)**
Debezium reads PostgreSQL's WAL (Write-Ahead Log) and streams every DB change to Kafka automatically. No code needed in the application layer. This is the correct approach at Phase 3 when you have 10+ services all needing to react to DB changes.

---

## 6. Geospatial Architecture

### The Problem at Scale

At MVP, Haversine + bounding box in application code works. At 50,000 workers and 100,000 jobs/month, you need:

1. Real-time worker location tracking (worker app pings location every 30 seconds when online)
2. Efficient "workers within X km" queries that update as workers move
3. Geofencing (detect when a worker enters/exits a locality)

### Phase 2: PostGIS

**Migration from MVP lat/lng columns:**

```sql
-- Add PostGIS extension
CREATE EXTENSION IF NOT EXISTS postgis;

-- Add geography column to workers
ALTER TABLE workers ADD COLUMN location GEOGRAPHY(POINT, 4326);

-- Populate from existing lat/lng
UPDATE workers
SET location = ST_SetSRID(ST_MakePoint(home_lng, home_lat), 4326)::geography
WHERE home_lat IS NOT NULL;

-- Create spatial index (GIST)
CREATE INDEX idx_workers_location ON workers USING GIST(location);

-- Now queries like this are fast (uses spatial index):
SELECT w.id, w.name,
       ST_Distance(w.location, ST_MakePoint(78.3742, 17.4611)::geography) AS distance_m
FROM workers w
WHERE w.kyc_status = 'approved'
  AND w.is_available = true
  AND ST_DWithin(
    w.location,
    ST_MakePoint(78.3742, 17.4611)::geography,
    10000  -- 10km in meters
  )
ORDER BY distance_m
LIMIT 50;
```

### Phase 3: Real-Time Worker Location with Redis Geo

When workers have the app open and are "available," they stream their location every 30 seconds. Storing this in PostgreSQL would cause 50,000 writes/minute at scale. Wrong tool.

**Redis GEOADD** is purpose-built for this:

```typescript
// Worker sends location update every 30 seconds
// worker-location-service (high-throughput Go service)

async updateWorkerLocation(workerId: string, lat: number, lng: number) {
  const pipeline = this.redis.pipeline();

  // Redis Geo: stores workers in a sorted set with geo hash
  pipeline.geoadd('workers:locations:active', lng, lat, workerId);

  // Set expiry: if worker doesn't update in 2 minutes, considered offline
  pipeline.setex(`worker:online:${workerId}`, 120, '1');

  await pipeline.exec();
}

// Find workers within 10km of a point
async getWorkersNearby(lat: number, lng: number, radiusKm: number, category: string) {
  // GEORADIUS — returns worker IDs sorted by distance
  const nearbyWorkerIds = await this.redis.georadius(
    'workers:locations:active',
    lng, lat,
    radiusKm, 'km',
    'ASC',    // Sort by distance
    'COUNT', 50  // Max 50 results
  );

  // Fetch full profiles from Redis cache or PostgreSQL
  return this.getWorkerProfiles(nearbyWorkerIds);
}
```

**Why Redis Geo over PostGIS for live locations:**

- PostGIS is better for persistent geospatial data (historical worker locations, geofences, area boundaries)
- Redis Geo is better for ephemeral, high-write location data (worker current position, changing every 30 seconds)
- At 50,000 online workers × 1 update/30s = 100,000 writes/minute — Redis handles this trivially. PostgreSQL at this write rate would require connection pooling gymnastics and replication lag management.

---

## 7. AI Recommendation & Matching System

### Phase 1 (MVP): Deterministic Rules

Already described. Simple, no ML.

### Phase 2: ML-Assisted Matching

**Trigger:** Switch to ML when:

- You have 50,000+ completed jobs (enough training data)
- Match rate drops below 80% (rules alone aren't working)
- You see clear patterns in which worker-job matches succeed vs. fail

**Features for matching model:**

```python
# matching/features.py

WORKER_FEATURES = [
    'distance_km',                    # Physical proximity
    'category_match',                 # Exact vs. adjacent category
    'avg_rating',                     # Historical quality signal
    'total_jobs_completed',           # Experience
    'jobs_in_this_locality',          # Local familiarity
    'response_rate',                  # Reliability signal
    'avg_time_to_bid',                # Eagerness/availability
    'win_rate',                       # How often bids are accepted
    'time_since_last_job',            # Are they actively working?
    'price_vs_locality_avg',          # Is their pricing competitive?
    'hour_of_day_preference',         # Do they work at this time?
    'day_of_week_preference',
]

CUSTOMER_FEATURES = [
    'job_urgency',
    'budget_min', 'budget_max',
    'customer_avg_rating_given',      # Is this customer reasonable?
    'previous_workers_used',          # Preferred worker patterns
    'time_since_last_job',            # Familiarity with platform
]

INTERACTION_FEATURES = [
    'worker_has_worked_with_customer',  # Repeat = high match probability
    'worker_in_customer_locality',
    'price_in_customer_budget',
]
```

**Model architecture:**

```python
# Phase 2: Start simple — LightGBM (gradient boosting)
# Why LightGBM over deep learning for matching:
# - Interpretable (can explain why a worker is recommended)
# - Excellent on tabular data with 20-50 features
# - Trains in minutes, not hours
# - No GPU needed

import lightgbm as lgb
from sklearn.model_selection import train_test_split

# Training data: historical (job, worker, was_accepted) tuples
# Label: 1 if worker was accepted for this job, 0 if bid was submitted but rejected

model = lgb.LGBMClassifier(
    n_estimators=500,
    learning_rate=0.05,
    max_depth=6,
    num_leaves=31,
    objective='binary',
    metric='auc',
    class_weight='balanced',  # Handle imbalanced classes (more rejections than accepts)
)

model.fit(
    X_train, y_train,
    eval_set=[(X_val, y_val)],
    callbacks=[lgb.early_stopping(stopping_rounds=50)]
)

# Model output: probability that a given worker would be selected for a given job
# Use this probability to rank workers in the feed
```

**Serving Infrastructure:**

```python
# matching-service/api.py (FastAPI)
from fastapi import FastAPI
import lightgbm as lgb
import numpy as np
import pickle
from redis import Redis

app = FastAPI()
redis = Redis(host=os.environ['REDIS_HOST'])

# Load model at startup — keep in memory
model = lgb.Booster(model_file='model.txt')

@app.post('/match/score')
async def score_matches(request: MatchRequest):
    """
    Given a job and list of candidate workers (from geo query),
    return workers ranked by match probability.
    """
    features = build_feature_matrix(request.job, request.candidates)
    scores = model.predict(features)

    ranked = sorted(
        zip(request.candidates, scores),
        key=lambda x: x[1],
        reverse=True
    )

    return {
        'matches': [
            { 'worker_id': w['id'], 'score': float(s) }
            for w, s in ranked[:20]  # Top 20 matches
        ]
    }
```

**Retraining Pipeline (automated):**

- Daily: new completed job data flows to BigQuery via Kafka
- Weekly: retrain model on last 90 days of data
- Model validation: AUC > 0.75 required to deploy
- Deployment: Blue-green in EKS (old model stays up until new model health check passes)
- Rollback: One command — point model server to previous model version in S3

### Phase 3: Real-Time Personalization

At Phase 3, matching goes further:

- **Customer preference learning:** Customer's historical acceptance patterns (prefers lower price? prefers higher rating? prefers faster response?) encoded as a preference vector
- **Worker-side personalization:** Workers see different job feeds based on their win rate for similar jobs — high-confidence matches surfaced first
- **Contextual signals:** Time of day, day of week, weather (monsoon → plumbing spike), local events
- **Two-tower neural network:** Separate embedding towers for workers and customers, dot product similarity → scales to millions of workers efficiently

---

## 8. Fraud Detection Architecture

### Fraud Patterns in Home Services Marketplaces

1. **Off-platform transactions:** Worker and customer exchange contact and transact outside the app
2. **Fake job scams:** Worker posts fake jobs to inflate their job count
3. **Review rings:** A network of accounts mutual-reviewing each other
4. **Payment fraud:** Customer disputes a legitimate completed job
5. **Identity fraud:** Someone else's Aadhaar used for KYC
6. **Bid manipulation:** Fake worker accounts bidding to make a real worker's bid look competitive

### Fraud Detection Stack

**Layer 1: Rule-Based (Real-Time)**
Runs synchronously on every transaction. Simple rules that catch obvious fraud:

```typescript
// fraud-rules.service.ts

const RULES: FraudRule[] = [
  {
    name: "off_platform_signal",
    check: async (event) => {
      // If worker and customer both stop using app within 30 minutes of matching
      // AND no chat messages exchanged — suspicious
      const chatActivity = await getChatActivity(event.job_id, minutes(30));
      const workerActive = await wasUserActive(event.worker_id, minutes(30));
      const customerActive = await wasUserActive(
        event.customer_id,
        minutes(30),
      );
      return !chatActivity && !workerActive && !customerActive;
    },
    severity: "medium",
    action: "flag_for_review",
  },
  {
    name: "impossible_completion_time",
    check: async (event) => {
      // Job started and completed within 5 minutes — suspicious for complex jobs
      const job = await getJob(event.job_id);
      const completionMinutes = (job.completed_at - job.started_at) / 60000;
      return completionMinutes < 5 && job.category !== "simple_tasks";
    },
    severity: "high",
    action: "hold_payout",
  },
  {
    name: "review_ring_signal",
    check: async (event) => {
      // Worker and customer reviewed each other on multiple jobs in both directions
      const mutualReviews = await countMutualReviews(
        event.worker_id,
        event.customer_id,
      );
      return mutualReviews >= 3;
    },
    severity: "high",
    action: "suspend_reviews",
  },
];
```

**Layer 2: ML-Based (Near Real-Time, 5-second latency)**
Runs asynchronously via Kafka consumer. Uses a trained model on historical fraud labels:

```python
# fraud-detection-service/detector.py

FRAUD_FEATURES = [
    'account_age_days',
    'jobs_completed_last_7_days',
    'payment_amount',
    'time_since_last_job',
    'has_chat_messages',
    'job_completion_time_minutes',
    'worker_customer_previous_jobs',
    'worker_bid_amount_vs_avg',
    'customer_dispute_rate',
    'worker_cancellation_rate',
    'ip_address_diversity',           # Multiple accounts same IP
    'device_fingerprint_reuse',       # Same device, multiple accounts
    'review_submission_speed',        # Reviewed within 60 seconds = suspicious
]

# XGBoost classifier trained on labeled fraud cases
# Labels: ops team marks confirmed fraud cases monthly
# Class weight heavily imbalanced (fraud is rare) — use focal loss
```

**Layer 3: Graph Analysis (Batch, Daily)**
Review ring detection requires graph analysis — find clusters of accounts that mutually review each other.

```python
# fraud-batch/review_rings.py
import networkx as nx

# Build directed graph: review from A to B = edge A→B
def detect_review_rings(reviews_df):
    G = nx.DiGraph()
    for _, row in reviews_df.iterrows():
        G.add_edge(row['reviewer_id'], row['reviewee_id'],
                   rating=row['rating'], job_id=row['job_id'])

    # Find strongly connected components (mutual review groups)
    sccs = list(nx.strongly_connected_components(G))

    # Flag SCCs with >3 members where all ratings are 5 stars
    suspicious = []
    for scc in sccs:
        if len(scc) >= 3:
            subgraph = G.subgraph(scc)
            edges = list(subgraph.edges(data=True))
            avg_rating = sum(e[2]['rating'] for e in edges) / len(edges)
            if avg_rating >= 4.8:
                suspicious.append({
                    'accounts': list(scc),
                    'edge_count': len(edges),
                    'avg_rating': avg_rating
                })

    return suspicious
```

**Device Fingerprinting:**
Use `expo-device` on mobile to collect a device fingerprint (device model, OS version, screen resolution, timezone). Store per account. If 3+ accounts share the same device fingerprint → automatic flag.

---

## 9. Analytics & Data Warehousing

### Analytics Architecture

```
PostgreSQL (Operational DB)
     │
     │  Debezium CDC (Change Data Capture)
     │  — reads PostgreSQL WAL
     ▼
Kafka Topics
     │
     │  Kafka Connect S3 Sink
     │  — streams raw events to S3
     ▼
S3 Data Lake (Raw)
     │
     │  AWS Glue ETL Jobs (nightly)
     │  — transform, clean, model
     ▼
BigQuery / Redshift (Data Warehouse)
     │
     │  dbt models
     │  — business logic in SQL
     ▼
Looker Studio / Metabase (BI Layer)
```

### Why BigQuery over Redshift

**BigQuery advantages:**

- Serverless — no cluster management, no vacuuming, no idle cost
- Pricing model: $5/TB queried — at analytics scale, often cheaper
- Columnar storage is automatic
- ML built-in (BigQuery ML for simple models)
- GIS functions excellent for geospatial analytics (job density heatmaps)

**Redshift advantages:**

- Stay within AWS ecosystem (no cross-cloud data transfer)
- Better for high-frequency, consistent queries (reserved capacity)
- More familiar SQL dialect

**Decision: BigQuery** — we're at early scale, serverless wins. If querying costs exceed $500/month, evaluate Redshift.

### dbt Data Model

```sql
-- models/marts/core/jobs_fact.sql
-- One row per job, denormalized for analytics

SELECT
    j.id AS job_id,
    j.created_at,
    j.matched_at,
    j.completed_at,
    TIMESTAMP_DIFF(j.matched_at, j.created_at, MINUTE) AS minutes_to_match,
    TIMESTAMP_DIFF(j.completed_at, j.matched_at, HOUR) AS job_duration_hours,
    j.status,
    j.category_id,
    c.slug AS category_slug,
    c.name_en AS category_name,
    j.locality,
    j.pincode,
    j.lat, j.lng,
    j.urgency,
    j.budget_min,
    j.budget_max,
    b.amount AS accepted_bid_amount,
    bid_counts.count AS total_bids_received,
    p.gross_amount,
    p.platform_commission,
    p.worker_payout,
    r_cust.rating AS customer_rating_of_worker,
    r_work.rating AS worker_rating_of_customer,
    cu.city AS customer_city,
    wu.city AS worker_city

FROM jobs j
LEFT JOIN categories c ON j.category_id = c.id
LEFT JOIN bids b ON j.accepted_bid_id = b.id
LEFT JOIN (
    SELECT job_id, COUNT(*) AS count FROM bids GROUP BY 1
) bid_counts ON j.id = bid_counts.job_id
LEFT JOIN payments p ON j.id = p.job_id
LEFT JOIN reviews r_cust ON j.id = r_cust.job_id AND r_cust.reviewer_role = 'customer'
LEFT JOIN reviews r_work ON j.id = r_work.job_id AND r_work.reviewer_role = 'worker'
LEFT JOIN customers cu ON j.customer_id = cu.id
LEFT JOIN workers wr ON b.worker_id = wr.id
LEFT JOIN users wu ON wr.user_id = wu.id
```

### Key Analytics Queries

**Unit economics per city, per month:**

```sql
SELECT
    DATE_TRUNC(created_at, MONTH) AS month,
    customer_city AS city,
    category_slug,
    COUNT(*) AS jobs_posted,
    COUNTIF(status = 'completed') AS jobs_completed,
    COUNTIF(status = 'completed') / COUNT(*) AS completion_rate,
    AVG(IF(status = 'completed', accepted_bid_amount, NULL)) AS avg_job_value,
    SUM(IF(status = 'completed', platform_commission, 0)) AS total_commission,
    AVG(minutes_to_match) AS avg_minutes_to_match,
    AVG(customer_rating_of_worker) AS avg_customer_satisfaction
FROM jobs_fact
WHERE created_at >= '2026-01-01'
GROUP BY 1, 2, 3
ORDER BY 1 DESC, 6 DESC
```

### BI Tool: Metabase (self-hosted)

At Phase 2, use Metabase (open-source BI). Connects directly to BigQuery. Ops team creates dashboards without SQL knowledge. Self-hosted on a small EC2 instance: ~$15/month.

**Alternative: Looker Studio (Google)** — free, connects to BigQuery natively, but limited customization.

**Don't use Tableau or Power BI** at this stage — expensive ($70-100/user/month) and overkill for a team of 5-10.

---

## 10. Observability at Scale

### The Observability Triad: Logs + Metrics + Traces

**At MVP:** CloudWatch logs + Sentry errors + UptimeRobot. Sufficient.
**At Scale:** Datadog (or equivalent) for unified observability. Worth every rupee when debugging a distributed system.

### Logging: Structured + Centralized

```
Services → Filebeat/Fluentd → Kafka → Elasticsearch → Kibana

OR (simpler, cheaper):
Services → CloudWatch Logs → CloudWatch Insights (for structured queries)
```

**Structured log format (all services, language-agnostic):**

```json
{
  "timestamp": "2026-06-03T10:22:11.432Z",
  "service": "job-service",
  "version": "2.3.1",
  "level": "info",
  "trace_id": "abc123", // Propagated via W3C TraceContext header
  "span_id": "def456",
  "user_id": "uuid",
  "job_id": "uuid",
  "event": "job.status_changed",
  "from_status": "bidding",
  "to_status": "matched",
  "duration_ms": 23
}
```

### Distributed Tracing: OpenTelemetry

At Phase 2 with 3+ services, a request spans multiple services. When a job matching fails, which service caused it? You need traces.

**OpenTelemetry** is the standard. It's vendor-neutral — you instrument once, send to any backend.

```typescript
// NestJS service: add OTEL SDK
import { NodeSDK } from "@opentelemetry/sdk-node";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";

const sdk = new NodeSDK({
  resource: new Resource({ "service.name": "job-service" }),
  traceExporter: new OTLPTraceExporter({
    url: process.env.OTEL_EXPORTER_OTLP_ENDPOINT, // Points to Jaeger or Datadog
  }),
  instrumentations: [
    new HttpInstrumentation(),
    new NestInstrumentation(),
    new PgInstrumentation(),
    new RedisInstrumentation(),
  ],
});
```

**Backend options for traces:**

- **Jaeger** (self-hosted, free) — Good for Phase 2
- **Datadog APM** ($27/host/month) — Better UX, worth it at Phase 3 when tracing complexity grows
- **AWS X-Ray** — Tight AWS integration, decent for monolith, awkward for multi-language

### Metrics: Prometheus + Grafana

**Every service exposes a `/metrics` endpoint** in Prometheus format. Prometheus scrapes every 15 seconds. Grafana visualizes.

```typescript
// Custom business metrics (NestJS)
import { InjectMetric } from "@willsoto/nestjs-prometheus";
import { Counter, Histogram } from "prom-client";

export class JobsService {
  constructor(
    @InjectMetric("jobs_posted_total")
    private jobsPostedCounter: Counter,
    @InjectMetric("job_match_duration_seconds")
    private matchDurationHistogram: Histogram,
  ) {}

  async createJob(dto: CreateJobDto) {
    const job = await this.jobRepo.save(dto);
    this.jobsPostedCounter.inc({ category: dto.category, city: dto.city });
    return job;
  }
}
```

**Key Grafana Dashboards:**

1. **Platform Health:** Request rate, error rate, latency p50/p95/p99 per service
2. **Business Metrics:** Jobs posted, matched, completed per hour
3. **Infrastructure:** CPU, memory, disk per node
4. **Kafka:** Consumer lag per consumer group, message throughput
5. **Database:** Query time, connection count, replication lag
6. **Queue Health:** BullMQ job counts by state (waiting/active/failed)

### Alerting Rules

```yaml
# Prometheus alerting rules

groups:
  - name: platform
    rules:
      - alert: HighErrorRate
        expr: rate(http_requests_total{status=~"5.."}[5m]) / rate(http_requests_total[5m]) > 0.01
        for: 2m
        severity: critical
        annotations:
          summary: "Error rate above 1% for 2 minutes"

      - alert: SlowPaymentWebhook
        expr: histogram_quantile(0.95, rate(webhook_processing_duration_seconds_bucket{type="payment"}[5m])) > 5
        for: 1m
        severity: critical
        annotations:
          summary: "Payment webhooks taking >5s at p95"

      - alert: KafkaConsumerLag
        expr: kafka_consumer_lag_sum{group="payment-service"} > 1000
        for: 5m
        severity: warning
        annotations:
          summary: "Payment service kafka consumer is lagging"

      - alert: PayoutFailed
        expr: increase(payout_failures_total[10m]) > 0
        for: 0m
        severity: critical # Always alert immediately on payout failures
```

---

## 11. Multi-Region Deployment

### When to Go Multi-Region

**Don't go multi-region for India during Phase 1 or 2.** All our cities (Hyderabad, Bangalore, Mumbai, Delhi) are within one AWS region: `ap-south-1` (Mumbai). Latency from anywhere in India to Mumbai is <50ms. Single region is fine.

**Go multi-region when:**

- Expanding internationally (Southeast Asia, Middle East)
- Regulatory requirement (data sovereignty laws require data to stay in-state — unlikely in our case)
- RTO/RPO requirements demand regional failover (<15 minute recovery)

**Target configuration (Phase 3 — international expansion):**

```
Primary: ap-south-1 (Mumbai) — India
DR:      ap-southeast-1 (Singapore) — Southeast Asia future expansion

Active-Passive setup (not Active-Active)
— Active-Active at database level is complex and requires careful conflict resolution
— Active-Passive is simpler: one region handles all writes, the other is standby
```

### Active-Passive Configuration

```
Mumbai (Primary — writes + reads)        Singapore (Standby — reads only)
┌────────────────────────┐               ┌────────────────────────┐
│  API Services (EKS)    │               │  API Services (EKS)    │
│  Read + Write traffic  │               │  Read traffic only     │
└──────────┬─────────────┘               └──────────┬─────────────┘
           │                                         │
┌──────────▼─────────────┐   Async       ┌──────────▼─────────────┐
│  RDS PostgreSQL         ├──replication─►│  RDS Read Replica       │
│  Primary                │              │  (Mumbai → Singapore)   │
└─────────────────────────┘               └─────────────────────────┘
           │                                         │
┌──────────▼─────────────┐               ┌──────────▼─────────────┐
│  ElastiCache Redis      │   Replication │  ElastiCache Redis      │
│  (Global Datastore)     ├─────────────►│  (Read replica)         │
└─────────────────────────┘               └─────────────────────────┘
```

**Route 53 Health Check + DNS Failover:**

```
kaamwala.in → Route 53
  ├── Primary: api-mumbai.kaamwala.in (weight: 100, health check: /health)
  └── Secondary: api-singapore.kaamwala.in (weight: 0, failover: only if primary fails)
```

**Failover process (< 5 minutes):**

1. Route 53 detects Mumbai endpoint unhealthy (3 consecutive health check failures)
2. DNS automatically routes traffic to Singapore
3. Singapore reads from its read replica (slightly stale, <30 seconds)
4. Singapore's services switch to write mode (RDS read replica promoted to primary)
5. Alert sent to ops team

---

## 12. Disaster Recovery

### RTO/RPO Targets

| Scenario             | RTO      | RPO       | Strategy                             |
| -------------------- | -------- | --------- | ------------------------------------ |
| EC2 instance failure | <5 min   | 0         | Auto-scaling group replaces instance |
| AZ failure           | <15 min  | <5 min    | Multi-AZ RDS failover, EKS multi-AZ  |
| Region failure       | <30 min  | <30 min   | DNS failover to Singapore            |
| Data corruption      | <4 hours | <24 hours | RDS point-in-time restore            |
| Full data loss       | <8 hours | <7 days   | S3 cross-region backup restore       |

### Backup Strategy

**PostgreSQL (RDS):**

- Automated daily snapshots: retained 35 days
- Point-in-time recovery: enabled (5 minute granularity)
- Cross-region snapshot copy to Singapore: weekly
- **Test restores monthly** — if you've never tested a restore, you don't have backups

**Redis (ElastiCache):**

- Daily snapshots (AOF + RDB)
- Redis is NOT the source of truth — it's a cache + queue
- If Redis dies, we rebuild from PostgreSQL + requeue failed BullMQ jobs

**S3 (Media):**

- Versioning enabled
- Cross-region replication to Singapore bucket
- MFA delete protection on media bucket

**Application Code:**

- Git is the backup — GitHub + protected main branch

### Runbooks

Every failure mode has a documented runbook:

```markdown
# Runbook: RDS Primary Failure

## Detection

- CloudWatch alarm: RDSConnection drops to 0
- Application error logs: "ECONNREFUSED" to DB host

## Steps (target: <15 minutes)

1. Verify it's RDS, not application issue
   curl https://api.kaamwala.in/health | jq .db
2. Check RDS console — is failover in progress?
   (Multi-AZ failover is automatic — wait 3-5 minutes)
3. If no automatic failover, initiate manually:
   aws rds failover-db-cluster --db-cluster-identifier kaamwala-db
4. Verify new primary endpoint
   aws rds describe-db-instances --query 'DBInstances[0].Endpoint'
5. Update SSM Parameter Store with new endpoint if needed
6. Restart application if environment variable cached

## Post-incident

- File incident report
- Verify no data loss (compare last transaction before failover)
- Review why automatic failover didn't trigger
```

---

## 13. Security Architecture (Enterprise Grade)

### Zero Trust Networking

**MVP:** Monolith in private subnet behind ALB. Fine.
**Scale:** Multiple services communicate with each other. Service-to-service communication needs authentication too.

**Service Mesh: AWS App Mesh (or Istio)**
Every service-to-service call is:

1. Encrypted via mTLS (mutual TLS — both sides present certificates)
2. Authenticated (Envoy sidecar validates service identity via SPIFFE/SPIRE)
3. Authorized (only job-service can call payment-service's internal endpoints)

**Why not Istio:** Istio is extremely complex — adds 10+ Kubernetes resources, significant CPU overhead per pod, and requires dedicated expertise. For a 10-service system, AWS App Mesh (or Linkerd — lighter than Istio) is sufficient.

### Secret Management at Scale

**MVP:** AWS Secrets Manager fetched at startup.
**Scale:** HashiCorp Vault

**Why Vault over Secrets Manager at scale:**

- Dynamic secrets: Vault generates short-lived PostgreSQL credentials (1-hour TTL) — no long-lived passwords in the system
- Fine-grained audit log: every secret access logged with service identity
- Secret rotation: automatic rotation of database passwords without service restart
- Multi-cloud compatible: works beyond AWS

```hcl
# Vault policy for job-service
path "database/creds/job-service" {
  capabilities = ["read"]
}

path "secret/kaamwala/job-service/*" {
  capabilities = ["read"]
}

# job-service gets read-only DB credentials that expire in 1 hour
# No static password anywhere in the system
```

### WAF (Web Application Firewall)

At scale, add AWS WAF in front of ALB/API Gateway:

```hcl
resource "aws_wafv2_web_acl" "main" {
  name  = "kaamwala-waf"
  scope = "REGIONAL"

  rule {
    name     = "AWSManagedRulesCommonRuleSet"  # OWASP Top 10 protection
    priority = 1
    override_action { none {} }
    statement {
      managed_rule_group_statement {
        name        = "AWSManagedRulesCommonRuleSet"
        vendor_name = "AWS"
      }
    }
  }

  rule {
    name     = "RateLimitRule"
    priority = 2
    action { block {} }
    statement {
      rate_based_statement {
        limit              = 2000  # Requests per 5 minutes per IP
        aggregate_key_type = "IP"
      }
    }
  }
}
```

### Security Scanning in CI/CD

```yaml
# .github/workflows/security.yml (runs on every PR)

jobs:
  security:
    steps:
      - name: SAST (Static Analysis)
        uses: github/codeql-action/analyze@v3 # Free for open source

      - name: Dependency vulnerability scan
        run: npm audit --audit-level=high

      - name: Container image scan
        uses: aquasecurity/trivy-action@master
        with:
          image-ref: "${{ env.ECR_REGISTRY }}/kaamwala-api:${{ github.sha }}"
          severity: "CRITICAL,HIGH"
          exit-code: "1" # Fail the build on critical vulnerabilities

      - name: Infrastructure scan
        uses: bridgecrewio/checkov-action@master
        with:
          directory: infrastructure/
```

### PCI DSS Considerations

We use Razorpay for all payment processing. Razorpay is PCI-DSS Level 1 compliant. As long as we:

1. Never store raw card numbers (we don't — Razorpay tokenizes)
2. Never log payment details
3. Use Razorpay's hosted checkout (we do via their mobile SDK)

We operate under "PCI SAQ A" — the simplest compliance tier. No PCI audit needed.

---

## 14. Organizational Scaling — Engineering Teams

### Conway's Law and Service Boundaries

_"Organizations design systems that mirror their communication structures."_

Your service decomposition should mirror your team structure. Don't create a microservice if you don't have a team to own it.

### Team Evolution

**Phase 1 (MVP): 2 engineers**

- One team. One codebase. One deployment.
- No ceremony needed.

**Phase 2 (Seed, Month 6-18): 4-8 engineers**

- Split into two squads:
  - **Platform Squad:** Auth, KYC, Infrastructure, DevOps (2-3 engineers)
  - **Product Squad:** Jobs, Matching, Chat, Reviews (3-4 engineers)
  - **Data/ML:** Part-time or first ML hire (1 engineer)

**Phase 3 (Series A, Month 19-36): 15-30 engineers**

- Squads organized around product domains:
  - **Marketplace Squad:** Job matching, bidding, feed algorithms (3-5 engineers)
  - **Payments Squad:** Escrow, payouts, worker financial products (3-4 engineers)
  - **Worker Experience Squad:** Onboarding, KYC, welfare, analytics (3-4 engineers)
  - **Customer Experience Squad:** Customer app, recommendations (3-4 engineers)
  - **Platform Squad:** Infrastructure, security, developer tooling (3-4 engineers)
  - **Data Squad:** Warehouse, ML, analytics (3-4 engineers)

### Engineering Culture at Scale

**Principles to establish early (before they become problems):**

1. **You build it, you run it.** The team that builds a service owns its on-call rotation. No "throw over the wall to ops."

2. **Document before you ship.** Every PR that changes a public API requires API documentation update. Non-negotiable.

3. **Feature flags everywhere.** No big-bang releases. New features behind flags, enabled gradually.

4. **SLO-driven development.** Every service defines its SLOs before launch:
   - Availability: 99.9% (43 minutes downtime/month)
   - Latency: p95 < 500ms
   - Error rate: < 0.1%

5. **Blameless post-mortems.** Every incident with impact > 30 minutes gets a post-mortem published internally. Never blame individuals.

---

## 15. Full Technology Stack Evolution

| Component          | MVP (Months 1-6)         | Phase 2 (Months 7-18)              | Phase 3 (Months 19-36+)                       |
| ------------------ | ------------------------ | ---------------------------------- | --------------------------------------------- |
| **Backend**        | NestJS monolith          | NestJS + 2-3 extracted services    | 8-12 microservices                            |
| **Mobile**         | React Native (Expo)      | React Native (Expo, bare workflow) | React Native + Performance optimizations      |
| **Admin**          | Next.js (Vercel)         | Next.js + Metabase                 | Custom tooling + Metabase                     |
| **API Gateway**    | AWS ALB                  | Kong Gateway                       | Kong Gateway + API versioning                 |
| **DB (primary)**   | RDS PostgreSQL single-AZ | RDS Multi-AZ + Read replica        | RDS Multi-AZ + Multiple read replicas         |
| **DB (search)**    | PostgreSQL FTS           | OpenSearch (Elasticsearch)         | OpenSearch with custom analyzers              |
| **Cache**          | ElastiCache single node  | ElastiCache Redis Cluster          | Redis Cluster + L1 in-process                 |
| **Queue**          | BullMQ (Redis)           | BullMQ → Kafka (MSK)               | Kafka MSK multi-broker                        |
| **Geospatial**     | Haversine (app code)     | PostGIS                            | PostGIS + Redis Geo                           |
| **AI/ML**          | None                     | LightGBM matching                  | Two-tower neural network, real-time inference |
| **Auth**           | JWT in monolith          | JWT service                        | JWT service + OAuth2 (enterprise)             |
| **Container**      | Docker Compose           | EKS (Kubernetes)                   | EKS multi-region                              |
| **IaC**            | Terraform                | Terraform + Helm                   | Terraform + ArgoCD (GitOps)                   |
| **Observability**  | Sentry + CloudWatch      | OpenTelemetry + Datadog            | Full Datadog suite                            |
| **Data warehouse** | None                     | BigQuery + dbt                     | BigQuery + dbt + ML features                  |
| **Security**       | AWS WAF off              | WAF + SAST in CI                   | Zero trust + Vault + SOC2                     |
| **Cost/month**     | ~$220                    | ~$3,000                            | ~$20,000+                                     |

---

## 16. Cost Model at Scale

### Phase 2 Infrastructure (~50,000 jobs/month, 3 cities)

| Service              | Config                          | Monthly Cost (USD)    |
| -------------------- | ------------------------------- | --------------------- |
| EKS (Kubernetes)     | 3x m5.xlarge worker nodes       | $450                  |
| RDS PostgreSQL       | db.m6g.2xlarge, Multi-AZ        | $500                  |
| ElastiCache Redis    | cache.r7g.large, 3-node cluster | $350                  |
| MSK (Kafka)          | kafka.m5.large, 3 brokers       | $400                  |
| OpenSearch           | r6g.large.search, 3 nodes       | $300                  |
| ALB + Kong           | Traffic at scale                | $80                   |
| S3 + CloudFront      | 5TB media, CDN                  | $120                  |
| Data Transfer        | 500GB/month out                 | $45                   |
| CloudWatch + Datadog | 10 hosts monitored              | $270                  |
| BigQuery             | 10TB queried/month              | $50                   |
| NAT Gateway          | 3 AZs                           | $100                  |
| **Total AWS/Infra**  |                                 | **~$2,665**           |
| HyperVerge KYC       | 5,000 workers/month             | $300                  |
| MSG91 SMS            | 50,000 OTPs                     | $75                   |
| Razorpay fees        | 2% of ₹5Cr GMV                  | Deducted from revenue |
| **Total**            |                                 | **~$3,040/month**     |

**Revenue at 50,000 jobs × ₹1,100 avg × 13% commission = ₹71.5L/month (~$85,000)**
**Infrastructure as % of revenue: 3.6%** — very healthy.

### Phase 3 Infrastructure (~250,000 jobs/month, 5 cities)

| Category                       | Monthly Cost (USD) |
| ------------------------------ | ------------------ |
| Compute (EKS, 15-20 nodes)     | $4,500             |
| Database (Multi-AZ + replicas) | $3,000             |
| Redis Cluster                  | $1,500             |
| Kafka MSK                      | $1,200             |
| OpenSearch                     | $1,500             |
| CDN + S3                       | $800               |
| Datadog (30 hosts)             | $1,500             |
| BigQuery + Glue                | $500               |
| ML inference (GPU spot)        | $1,000             |
| Other (WAF, Route53, etc.)     | $1,000             |
| **Total**                      | **~$16,500**       |

**Revenue at 250,000 jobs × ₹1,300 × 12% = ₹39Cr/month (~$470,000)**
**Infrastructure as % of revenue: 3.5%** — excellent unit economics.

---

## 17. The Migration Playbook

### How to Move from Monolith to Services Without Breaking Production

**Rule 1: Never do a big-bang migration.**
Extract one service at a time. Keep the monolith running alongside new services.

**Rule 2: The monolith is the source of truth until the service is proven.**
Run the new service in shadow mode first — it receives the same requests as the monolith, its responses are logged but not returned to users. Only switch when shadow responses match monolith responses 99.9%+ of the time.

**Rule 3: Database migrations are the hardest part.**
When extracting the Payment Service, the payment tables currently live in the shared monolith DB. The migration path:

```
Step 1: Duplicate — Payment Service reads/writes to monolith DB (shared DB access)
Step 2: Partition — Payment tables moved to separate schema in same DB
Step 3: Separate — Payment tables moved to separate PostgreSQL instance
         (two-phase commit or saga pattern for cross-service transactions)
Step 4: Decouple — Monolith references payment data via Payment Service API only
```

This takes months, not weeks. Budget for it.

**Rule 4: Sagas for distributed transactions.**
When a job is matched (job-service), a payment must be created (payment-service), and both worker and customer must be notified (notification-service). In a monolith, this is one database transaction. In microservices, there's no global transaction.

**Saga pattern (choreography-based):**

```
1. job-service publishes: job.bid_accepted
2. payment-service consumes: creates Razorpay order, publishes: payment.order_created
3. job-service consumes: updates job.status = MATCHED, publishes: job.matched
4. notification-service consumes: sends push to both parties
5. chat-service consumes: creates chat room

Compensating transactions (rollback):
- If payment.order_created fails → job-service reverts bid acceptance
- If payment fails (customer cancels) → job-service cancels the match, notifies worker
```

This is complex. This is why we don't do microservices at MVP. But with Kafka already in place from Phase 2, the Saga events are just more topics.

---

_End of Document 2: Future Scale Architecture_

---

## Summary Table: When to Adopt Each Technology

| Technology       | Adopt When                                           | Don't Adopt If                |
| ---------------- | ---------------------------------------------------- | ----------------------------- |
| Microservices    | >4 engineers blocked by monolith deployments         | Just started building         |
| Kafka            | 3+ services need same events, >100K msgs/day         | Only 1-2 services             |
| PostGIS          | >50K workers, complex geo queries                    | Haversine works fine          |
| Redis Cluster    | Single node >10GB or >100K ops/sec                   | Simple caching needs          |
| OpenSearch       | >50K workers, need faceted search                    | PostgreSQL FTS is fast enough |
| Kubernetes (EKS) | 3+ services to orchestrate, >5 engineers             | One or two services           |
| Datadog          | 3+ services, distributed debugging needed            | Single service, low traffic   |
| BigQuery         | Need analytics on >1M rows                           | Can query PostgreSQL directly |
| Multi-region     | International expansion or >99.95% SLA needed        | India-only operations         |
| GraphQL API      | Complex client data requirements, API federation     | Simple CRUD REST works        |
| ML Matching      | >50K completed jobs (training data), match rate <80% | No historical data            |
| Vault (secrets)  | >5 services, need dynamic secrets rotation           | Simple single-service secrets |
| Service Mesh     | mTLS between services critical, traffic management   | Small number of services      |

_Version 1.0 — KaamWala Technical Architecture Documents — June 2026_
