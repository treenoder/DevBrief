import { SessionStore, resolveWorkItemUrl } from './store.js';
import type { DevBriefSession } from './types.js';

const DEMO_BEFORE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="440" viewBox="0 0 840 440">
  <rect width="840" height="440" fill="#0f172a"/>
  <rect x="24" y="20" width="792" height="52" rx="10" fill="#1e293b"/>
  <text x="44" y="52" fill="#e2e8f0" font-family="Segoe UI, sans-serif" font-size="18" font-weight="600">Webhook Console — Endpoint #WH-204 (BEFORE)</text>
  <rect x="24" y="92" width="792" height="320" rx="12" fill="#111827" stroke="#334155"/>
  <text x="48" y="136" fill="#94a3b8" font-family="Segoe UI, sans-serif" font-size="14">Delivery Status: DROPPED_ON_TIMEOUT</text>
  <text x="48" y="172" fill="#f8fafc" font-family="Segoe UI, sans-serif" font-size="20" font-weight="600">Burst: 450 req/min  |  Rate Limit: None  |  DLQ: Not Supported</text>
  <rect x="48" y="210" width="240" height="44" rx="8" fill="#334155"/>
  <text x="72" y="238" fill="#94a3b8" font-family="Segoe UI, sans-serif" font-size="15">Manual Resend Unavailable</text>
  <rect x="48" y="286" width="740" height="92" rx="8" fill="#1f2937" stroke="#ef4444" stroke-dasharray="4 4"/>
  <text x="68" y="324" fill="#fca5a5" font-family="Segoe UI, sans-serif" font-size="15">Previous Behavior: Direct synchronous POST fails under target 429 spikes</text>
  <text x="68" y="352" fill="#cbd5e1" font-family="Segoe UI, sans-serif" font-size="13">Error: UpstreamRateLimitExceeded (HTTP 429) — event permanently lost</text>
</svg>`;

const DEMO_AFTER_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="440" viewBox="0 0 840 440">
  <rect width="840" height="440" fill="#0f172a"/>
  <rect x="24" y="20" width="792" height="52" rx="10" fill="#1e293b"/>
  <text x="44" y="52" fill="#e2e8f0" font-family="Segoe UI, sans-serif" font-size="18" font-weight="600">Webhook Console — Endpoint #WH-204 (AFTER TASK-1042)</text>
  <rect x="24" y="92" width="792" height="320" rx="12" fill="#111827" stroke="#22c55e"/>
  <rect x="48" y="114" width="196" height="30" rx="15" fill="#14532d"/>
  <text x="64" y="134" fill="#86efac" font-family="Segoe UI, sans-serif" font-size="13" font-weight="600">QUEUED_WITH_BACKOFF</text>
  <text x="48" y="180" fill="#f8fafc" font-family="Segoe UI, sans-serif" font-size="20" font-weight="600">Rate Limit: 60/min  |  Retries: 3/5  |  Dead-Letter Queue: Enabled</text>
  <rect x="48" y="212" width="220" height="44" rx="8" fill="#2563eb"/>
  <text x="72" y="239" fill="#ffffff" font-family="Segoe UI, sans-serif" font-size="15" font-weight="600">Replay Failed Events</text>
  <rect x="48" y="286" width="740" height="92" rx="8" fill="#052e16" stroke="#22c55e"/>
  <text x="68" y="322" fill="#86efac" font-family="Segoe UI, sans-serif" font-size="15">Verified: Go Webhook Worker throttled bursts and persisted exhausted events to DLQ</text>
  <text x="68" y="350" fill="#cbd5e1" font-family="Segoe UI, sans-serif" font-size="13">HTTP 202 Accepted • Delivery id=dlv_99104 • Replay succeeded in 38ms</text>
</svg>`;

export function seedDemoSession(store: SessionStore, workspacePath?: string): DevBriefSession {
  const sessionId = 'TASK-1042';
  const now = new Date().toISOString();

  const beforeImg = store.saveAssetBuffer(sessionId, 'webhook-before', '.svg', DEMO_BEFORE_SVG);
  const afterImg = store.saveAssetBuffer(sessionId, 'webhook-after', '.svg', DEMO_AFTER_SVG);

  const session: DevBriefSession = {
    id: sessionId,
    title: 'Rate-Limited Webhook Delivery with Exponential Backoff & Dead-Letter Queue',
    pbiId: 'TASK-1042',
    pbiUrl: resolveWorkItemUrl('TASK-1042', undefined, store.getConfig()),
    workspacePath: workspacePath || process.cwd(),
    phase: 'review',
    createdAt: now,
    updatedAt: now,
    specApprovedAt: now,
    humanNotes:
      'Before opening PR: double-check Redis TTL on per-tenant rate limiter keys and confirm DLQ replay enforces the same HMAC signature header.',
    activityLog: [
      { ts: now, actor: 'agent', summary: 'Attached Before/After console screenshots & DB verification query' },
      { ts: now, actor: 'agent', summary: 'Published 3 Decision-First review cards (including cross-stack Go bridge)' },
      { ts: now, actor: 'human', summary: 'Approved Context, Open Questions, and 2 Blast Radius invariants' },
      { ts: now, actor: 'agent', summary: 'Created TASK-1042 onboarding briefing with AS-IS/TO-BE diagrams' },
    ],
    overview: {
      tldr: 'Moves outbound webhook dispatch from synchronous HTTP calls inside the TypeScript API gateway to an asynchronous Go delivery worker backed by a Token Bucket rate limiter and a Dead-Letter Queue (DLQ) for safe replay.',
      businessGoal: 'Partner endpoints frequently return HTTP 429 during traffic spikes, causing dropped webhook events and manual support escalations.',
      whyNow: 'Traffic doubled last month and several enterprise partners require guaranteed at-least-once webhook delivery with self-service replay.',
      affectedServices: [
        'services/api-gateway (TypeScript)',
        'services/webhook-worker (Go)',
        'apps/admin-dashboard (React)',
        'packages/event-schemas (JSON Schema)',
        'infra/redis-ratelimit (Redis)',
        'services/audit-logger (TypeScript)',
      ],
      relevantDocs: [
        { path: 'docs/architecture/webhooks.md', startLine: 1, endLine: 88, note: 'Outbound signing and delivery guarantees' },
        { path: 'docs/specs/queue-contracts.md', startLine: 25, endLine: 94, note: 'Message envelope format and retry policy' },
      ],
      asIsMermaid: `flowchart LR
  API["api-gateway (TS)"] -->|"sync POST (no limit)"| EXT["Partner Endpoint"]
  EXT -.->|"429 / Timeout -> dropped"| API`,
      toBeMermaid: `flowchart LR
  API["api-gateway (TS)"] -->|"TX: insert event + Outbox"| DB[("Primary DB")]
  DB -->|"enqueue"| Q["Queue"]
  Q --> WRK["webhook-worker (Go)"]
  WRK -->|"Token Bucket check"| REDIS[("Redis")]
  WRK -->|"POST + backoff"| EXT["Partner Endpoint"]
  WRK -.->|"after 5 retries"| DLQ[("Dead-Letter Queue")]`,
      updatedAt: now,
    },
    walkthrough: [
      {
        id: 'step-1',
        order: 1,
        title: 'API Gateway decouples event creation from HTTP delivery',
        service: 'services/api-gateway',
        simpleExplanation:
          'Previously the API gateway sent HTTP requests to partner URLs directly inside the request lifecycle. Now it stores the webhook event in an Outbox table inside the same database transaction and immediately returns HTTP 202 Accepted.',
        whyItMatters:
          'A slow or unreachable partner server can no longer stall API gateway threads or cause database writes and webhook notifications to drift out of sync.',
        technicalDetails:
          'WebhookDispatcher.enqueue() writes to webhook_outbox with an IdempotencyKey (UUIDv7) inside the active Postgres transaction.',
        codeRefs: [
          { path: 'services/api-gateway/src/webhooks/dispatcher.ts', startLine: 18, endLine: 64, symbol: 'enqueueEvent' },
        ],
        relatedTerms: ['Outbox', 'IdempotencyKey'],
        humanUnderstood: true,
      },
      {
        id: 'step-2',
        order: 2,
        title: 'Go worker enforces per-endpoint Token Bucket rate limits',
        service: 'services/webhook-worker',
        simpleExplanation:
          'The Go delivery worker pulls queued events and checks a Redis Token Bucket before calling the partner endpoint. If a partner allows 60 requests/minute, excess deliveries are delayed smoothly instead of triggering 429 bursts.',
        whyItMatters:
          'Prevents one noisy tenant from saturating partner limits or starving other tenants sharing the worker pool.',
        technicalDetails:
          'Uses a single atomic Redis Lua script in limiter/bucket.go so concurrent worker goroutines never race on token counts.',
        codeRefs: [
          { path: 'services/webhook-worker/internal/limiter/bucket.go', startLine: 22, endLine: 79, symbol: 'Allow' },
        ],
        relatedTerms: ['Token Bucket', 'Dead-Letter Queue'],
        humanUnderstood: false,
      },
      {
        id: 'step-3',
        order: 3,
        title: 'Exhausted retries land in the Dead-Letter Queue for replay',
        service: 'services/webhook-worker',
        simpleExplanation:
          'If delivery fails 5 times with exponential backoff (10s, 30s, 2m, 10m, 30m), the worker writes the payload and last HTTP error into the Dead-Letter Queue (DLQ) table so operators can inspect and replay it from the Admin Dashboard.',
        whyItMatters:
          'Zero silent data loss during partner outages, and support can replay failed events with one click once the partner recovers.',
        technicalDetails:
          'dlq_events stores payload_json, last_status_code, attempts, and replayed_at; replay re-enqueues with the original event_id.',
        codeRefs: [
          { path: 'services/webhook-worker/internal/delivery/dlq.go', startLine: 14, endLine: 62, symbol: 'MoveToDLQ' },
        ],
        relatedTerms: ['Dead-Letter Queue', 'IdempotencyKey'],
        humanUnderstood: false,
      },
    ],
    glossary: [
      {
        term: 'Token Bucket',
        shortDef: 'Rate-limiting algorithm that refills tokens at a steady rate while allowing short bursts.',
        beginnerExplanation:
          'Imagine a bucket that holds up to N tokens and gains R tokens per second. Each outbound webhook removes 1 token; if the bucket is empty, the delivery waits until a token refills.',
        analogy: 'Like an arcade machine that hands you 1 coin per second up to a maximum pocket size of 10 coins.',
        whereUsed: 'services/webhook-worker/internal/limiter/bucket.go',
      },
      {
        term: 'Outbox',
        shortDef: 'Pattern for reliable event publishing by writing to a table inside the same SQL transaction.',
        beginnerExplanation:
          'Instead of committing to SQL and making a separate network call to the queue (where one can fail), both domain data and the outgoing event are saved atomically in one transaction.',
        analogy: 'Like dropping a letter into your office outbox tray before finishing a task, rather than walking to the post office mid-task.',
        whereUsed: 'services/api-gateway/src/webhooks/dispatcher.ts',
      },
      {
        term: 'Dead-Letter Queue',
        shortDef: 'Dedicated storage for messages that repeatedly failed delivery after all retries.',
        beginnerExplanation:
          'Instead of dropping failed events or retrying them forever and blocking healthy traffic, exhausted messages are moved to a safe holding table for inspection and replay.',
        analogy: 'Like undeliverable mail held at the post office counter until the address is fixed.',
        whereUsed: 'services/webhook-worker, apps/admin-dashboard',
      },
      {
        term: 'IdempotencyKey',
        shortDef: 'Stable unique identifier allowing receivers to safely ignore duplicate deliveries.',
        beginnerExplanation:
          'Attached as an X-Webhook-Event-Id header so if a retry or manual replay sends the same event twice, the partner can deduplicate it safely.',
        whereUsed: 'HTTP header X-Webhook-Event-Id',
      },
    ],
    blastRadius: [
      {
        id: 'br-1',
        service: 'services/api-gateway',
        area: 'HMAC-SHA256 Webhook Payload Signing',
        riskLevel: 'critical',
        howItCurrentlyWorks: 'Gateway signs raw JSON bytes with the endpoint secret in header X-Signature-256.',
        whatCouldBreak: 'If re-serializing JSON inside the Go worker changes key ordering or whitespace, partner signature verification will fail.',
        invariant: 'The exact raw JSON payload bytes persisted in webhook_outbox MUST be signed and transmitted unmodified (including during DLQ replay).',
        dbOrApiEvidence: 'Verified in contract test suite: partners verify HMAC over exact HTTP request body bytes.',
        codeRefs: [{ path: 'services/api-gateway/src/webhooks/signer.ts', startLine: 10, endLine: 38 }],
        humanApproved: true,
      },
      {
        id: 'br-2',
        service: 'services/audit-logger',
        area: 'Delivery Audit Metrics Dashboard',
        riskLevel: 'high',
        howItCurrentlyWorks: 'Audit logger counts webhook_delivered and webhook_failed events emitted by the gateway.',
        whatCouldBreak: 'Moving HTTP delivery to the Go worker without emitting the same metric event names would make delivery dashboards drop to zero.',
        invariant: 'webhook-worker MUST emit webhook_delivered and webhook_failed events using the exact existing schema.',
        codeRefs: [{ path: 'services/audit-logger/src/consumers/webhookMetrics.ts', startLine: 15, endLine: 52 }],
        humanApproved: true,
      },
    ],
    openQuestions: [
      {
        id: 'oq-1',
        question: 'Should DLQ events expire automatically after a retention period?',
        context: 'Retention was not specified in the ticket, and high-volume tenants could accumulate large DLQ tables.',
        agentDefaultAssumption: 'Retain DLQ events for 14 days, then purge via a daily cleanup job.',
        options: [
          '14-day retention with daily cleanup',
          '30-day retention',
          'Keep indefinitely until manually cleared',
        ],
        impact: 'Determines index design and scheduled cleanup migration.',
        humanAnswer: '14-day retention with daily cleanup',
        answeredAt: now,
      },
    ],
    reviewCards: [
      {
        id: 'rev-1',
        title: 'Atomic Redis Token Bucket & Graceful Worker Pool in Go',
        category: 'new_stack_bridge',
        risk: 'critical',
        service: 'services/webhook-worker',
        stack: 'Go 1.23 + Redis',
        summary: 'Bounded goroutine worker pool checks an atomic Redis Lua token bucket and applies jittered exponential backoff before moving exhausted jobs to DLQ.',
        beforeBehavior: 'No worker existed; outbound webhooks were sent inline from the API gateway without rate limiting.',
        afterBehavior: 'Concurrent deliveries respect per-endpoint limits without race conditions and cleanly drain in-flight jobs on SIGTERM.',
        whyAgentChoseThis: 'Used a Redis Lua script instead of GET+SET in Go to guarantee atomicity across multiple worker replicas.',
        stackBridgeNote:
          'Mental model for JS/TS developers: Go `chan Job` works like an in-memory bounded async queue; `context.Context` is the equivalent of `AbortSignal` threaded through async calls so graceful shutdown cancels pending waits cleanly; `errgroup` is similar to `Promise.all` with structured cancellation.',
        diffs: [
          {
            filePath: 'services/webhook-worker/internal/delivery/worker.go',
            startLine: 52,
            language: 'go',
            snippet: `+ allowed, retryAfter, err := w.limiter.Allow(ctx, job.EndpointID, job.RateLimitPerMin)
+ if err != nil {
+     return fmt.Errorf("rate limiter check: %w", err)
+ }
+ if !allowed {
+     return w.queue.RequeueAfter(ctx, job, retryAfter)
+ }
+ return w.deliverWithSignature(ctx, job) // preserves raw payload bytes`,
          },
        ],
        codeRefs: [{ path: 'services/webhook-worker/internal/delivery/worker.go', startLine: 52, endLine: 74 }],
        humanVerdict: 'pending',
        updatedAt: now,
      },
      {
        id: 'rev-2',
        title: 'Preserve exact raw JSON bytes in Outbox for HMAC signature stability',
        category: 'security',
        risk: 'high',
        service: 'services/api-gateway',
        stack: 'TypeScript',
        summary: 'Stores pre-serialized payload_raw TEXT column instead of JSONB so Postgres never reorders JSON keys before HMAC signing.',
        beforeBehavior: 'Payload was serialized once inline right before fetch().',
        afterBehavior: 'Exact UTF-8 payload string is stored and reused verbatim across retries and DLQ replays.',
        whyAgentChoseThis: 'Enforces approved invariant br-1 (Postgres JSONB normalizes whitespace and key order, which would invalidate partner HMAC checks).',
        diffs: [
          {
            filePath: 'services/api-gateway/src/webhooks/dispatcher.ts',
            startLine: 29,
            language: 'typescript',
            snippet: `- const payload = event.data; // stored as JSONB
+ const payloadRaw = JSON.stringify(event.data); // exact bytes preserved for HMAC
+ const signature = signHmacSha256(endpoint.secret, payloadRaw);
+ await tx.insert(webhookOutbox).values({ id: eventId, payloadRaw, signature });`,
          },
        ],
        codeRefs: [{ path: 'services/api-gateway/src/webhooks/dispatcher.ts', startLine: 29, endLine: 44 }],
        humanVerdict: 'pending',
        updatedAt: now,
      },
      {
        id: 'rev-3',
        title: 'Config struct wiring, DTO types, and health endpoint (boilerplate)',
        category: 'boilerplate',
        risk: 'low',
        service: 'services/webhook-worker',
        stack: 'Go 1.23',
        summary: 'Environment variable parsing, struct tags, and standard /health JSON handler.',
        afterBehavior: 'Pure plumbing with no business logic — safe to skip during review.',
        diffs: [],
        codeRefs: [{ path: 'services/webhook-worker/cmd/worker/main.go', startLine: 14, endLine: 42 }],
        humanVerdict: 'approved',
        updatedAt: now,
      },
    ],
    verificationScenarios: [
      {
        id: 'ver-1',
        title: 'Burst of 120 events throttled to 60/min and failed endpoint routed to DLQ + replayed',
        kind: 'feature',
        service: 'api-gateway + webhook-worker + admin-dashboard',
        steps: [
          'Start api-gateway, webhook-worker, Redis, and admin-dashboard locally',
          'Send a burst of 120 events to endpoint #WH-204 configured at 60 req/min',
          'Simulate 5 consecutive 503 responses, verify event appears in DLQ, then click Replay',
        ],
        expectedOutcome: 'Rate stays <= 60/min, exhausted event lands in dlq_events, manual replay delivers with HTTP 200.',
        actualOutcome: 'Verified locally: bursts smoothed to 60/min, DLQ row recorded, replay delivered in 38ms.',
        status: 'passed',
        evidence: [
          {
            id: 'ev-demo-1',
            kind: 'before_after',
            title: 'Webhook Console: Before (Dropped 429) → After (Queued + DLQ Replay)',
            description: 'Local browser captures before and after implementing TASK-1042.',
            beforeAssetFile: beforeImg,
            assetFile: afterImg,
            createdAt: now,
          },
          {
            id: 'ev-demo-2',
            kind: 'db_query',
            title: 'DLQ table verification after replay',
            content: `SELECT delivery_id, endpoint_id, attempts, last_status_code, replayed_at IS NOT NULL AS replayed
FROM public.dlq_events
WHERE delivery_id = 'dlv_99104';

-- Result:
-- dlv_99104 | WH-204 | 5 | 503 | true`,
            createdAt: now,
          },
        ],
        humanVerdict: 'pending',
        updatedAt: now,
      },
      {
        id: 'ver-2',
        title: 'Regression: HMAC-SHA256 signature matches exact payload bytes on both initial send & replay',
        kind: 'regression',
        service: 'services/api-gateway + services/webhook-worker',
        linkedBlastRadiusId: 'br-1',
        steps: [
          'Capture X-Signature-256 header and raw body on initial delivery and on DLQ replay',
          'Verify both pass partner HMAC verifier with identical digest',
        ],
        expectedOutcome: 'Both initial and replayed requests produce byte-identical body and valid X-Signature-256.',
        actualOutcome: 'Verified: digest sha256=8f4c...e91a matched on both attempts.',
        status: 'passed',
        evidence: [
          {
            id: 'ev-demo-3',
            kind: 'log',
            title: 'Mock partner receiver signature verification log',
            content: `[INFO] receiver: delivery=dlv_99104 attempt=1 hmac_valid=true bytes=412
[INFO] receiver: delivery=dlv_99104 attempt=replay hmac_valid=true bytes=412`,
            createdAt: now,
          },
        ],
        humanVerdict: 'pending',
        updatedAt: now,
      },
    ],
    docUpdates: [
      {
        id: 'doc-1',
        docPath: 'docs/architecture/webhooks.md',
        section: 'Retry & Dead-Letter Queue Policy',
        reason: 'Documented new 5-step exponential backoff schedule, 14-day DLQ retention, and raw-byte HMAC preservation.',
        proposedChange:
          'Add retry schedule table, Redis Token Bucket configuration notes, and DLQ replay endpoint contract.',
        status: 'proposed',
      },
    ],
    feedback: [
      {
        id: 'fb-demo-1',
        targetType: 'walkthrough',
        targetId: 'step-2',
        targetLabel: 'Step 2: Token Bucket',
        kind: 'explain_simpler',
        message: 'What happens if Redis restarts while the worker is running?',
        createdAt: now,
        status: 'answered',
        agentReply:
          'If Redis is temporarily unreachable, `limiter.Allow()` returns an error and the worker requeues the job with a short backoff instead of dropping it or bypassing the partner rate limit. Once Redis is back, fresh buckets initialize automatically.',
        repliedAt: now,
      },
    ],
  };

  store.saveSession(session);

  store.syncGlossaryTerms(session.glossary);
  store.setGlossaryTermKnown('IdempotencyKey', true);

  store.upsertServiceCard({
    id: 'api-gateway',
    name: 'api-gateway',
    repoPath: 'services/api-gateway',
    stacks: ['TypeScript', 'Node.js', 'PostgreSQL'],
    purpose: 'Public API entry point handling authentication, validation, and transactional webhook outbox writes.',
    keyFlows: [
      'POST /events -> transactionally writes domain row + webhook_outbox',
      'Signs raw JSON payload bytes with endpoint HMAC secret',
    ],
    databasesAndTables: ['PrimaryDB: webhook_endpoints, webhook_outbox'],
    dependsOn: ['PostgreSQL'],
    usedBy: ['admin-dashboard', 'External API clients'],
    gotchas: [
      'Never store webhook payloads in JSONB — Postgres key reordering breaks partner HMAC-SHA256 verification.',
    ],
    localRunCommand: 'cd services/api-gateway && npm run dev',
    healthUrl: 'http://127.0.0.1:4000/health',
    ownerTeam: 'Platform API',
    linkSessionId: sessionId,
  });

  store.upsertServiceCard({
    id: 'webhook-worker',
    name: 'webhook-worker',
    repoPath: 'services/webhook-worker',
    stacks: ['Go 1.23', 'Redis', 'PostgreSQL'],
    purpose: 'Asynchronous outbound webhook dispatcher with per-endpoint Token Bucket rate limiting and DLQ routing.',
    keyFlows: [
      'Queue consumer -> Redis Token Bucket -> HTTP POST with exponential backoff',
      'Moves events failing 5 retries into dlq_events for operator replay',
    ],
    databasesAndTables: ['PrimaryDB: dlq_events, webhook_deliveries', 'Redis: rl:endpoint:*'],
    dependsOn: ['Redis', 'PostgreSQL', 'audit-logger'],
    usedBy: ['Partner Integrations', 'admin-dashboard (replay)'],
    gotchas: [
      'Graceful shutdown waits up to 15s for in-flight HTTP deliveries before cancelling contexts.',
      'Must keep emitting webhook_delivered / webhook_failed metric events for audit-logger.',
    ],
    localRunCommand: 'cd services/webhook-worker && go run ./cmd/worker',
    healthUrl: 'http://127.0.0.1:8085/health',
    ownerTeam: 'Integrations',
    linkSessionId: sessionId,
  });

  store.upsertServiceCard({
    id: 'admin-dashboard',
    name: 'admin-dashboard',
    repoPath: 'apps/admin-dashboard',
    stacks: ['React', 'TypeScript', 'Vite'],
    purpose: 'Operations UI for inspecting webhook delivery health, configuring endpoint rate limits, and replaying DLQ items.',
    keyFlows: [
      'Endpoint Detail view -> Failed Deliveries (DLQ) -> Replay Event',
    ],
    databasesAndTables: ['None (calls api-gateway endpoints)'],
    dependsOn: ['api-gateway'],
    usedBy: ['Support & Developer Experience'],
    gotchas: [
      'Replay button reuses the original X-Webhook-Event-Id so partner deduplication works cleanly.',
    ],
    localRunCommand: 'cd apps/admin-dashboard && npm run dev',
    healthUrl: 'http://127.0.0.1:5174',
    ownerTeam: 'Developer Experience',
    linkSessionId: sessionId,
  });

  return session;
}
