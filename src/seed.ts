import { SessionStore, resolveWorkItemUrl } from './store.js';
import type { DevBriefSession } from './types.js';

const DEMO_BEFORE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="440" viewBox="0 0 840 440">
  <rect width="840" height="440" fill="#0f172a"/>
  <rect x="24" y="20" width="792" height="52" rx="10" fill="#1e293b"/>
  <text x="44" y="52" fill="#e2e8f0" font-family="Segoe UI, sans-serif" font-size="18" font-weight="600">Billing Portal — Invoice #INV-88412 (BEFORE)</text>
  <rect x="24" y="92" width="792" height="320" rx="12" fill="#111827" stroke="#334155"/>
  <text x="48" y="136" fill="#94a3b8" font-family="Segoe UI, sans-serif" font-size="14">Status: FAILED_PAYMENT</text>
  <text x="48" y="172" fill="#f8fafc" font-family="Segoe UI, sans-serif" font-size="20" font-weight="600">Subtotal: $1,250.00  |  Partial Credit: Not Supported</text>
  <rect x="48" y="210" width="240" height="44" rx="8" fill="#334155"/>
  <text x="72" y="238" fill="#94a3b8" font-family="Segoe UI, sans-serif" font-size="15">Retry Full Payment Only</text>
  <rect x="48" y="286" width="740" height="92" rx="8" fill="#1f2937" stroke="#ef4444" stroke-dasharray="4 4"/>
  <text x="68" y="324" fill="#fca5a5" font-family="Segoe UI, sans-serif" font-size="15">Legacy Behavior: Python Billing Worker rejects partial credit memos</text>
  <text x="68" y="352" fill="#cbd5e1" font-family="Segoe UI, sans-serif" font-size="13">Error: CreditAmountMustMatchInvoiceTotal (HTTP 422)</text>
</svg>`;

const DEMO_AFTER_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="440" viewBox="0 0 840 440">
  <rect width="840" height="440" fill="#0f172a"/>
  <rect x="24" y="20" width="792" height="52" rx="10" fill="#1e293b"/>
  <text x="44" y="52" fill="#e2e8f0" font-family="Segoe UI, sans-serif" font-size="18" font-weight="600">Billing Portal — Invoice #INV-88412 (AFTER PBI-48210)</text>
  <rect x="24" y="92" width="792" height="320" rx="12" fill="#111827" stroke="#22c55e"/>
  <rect x="48" y="114" width="184" height="30" rx="15" fill="#14532d"/>
  <text x="64" y="134" fill="#86efac" font-family="Segoe UI, sans-serif" font-size="13" font-weight="600">PARTIALLY_CREDITED</text>
  <text x="48" y="180" fill="#f8fafc" font-family="Segoe UI, sans-serif" font-size="20" font-weight="600">Total: $1,250.00  |  Credit Applied: -$300.00  |  Balance Due: $950.00</text>
  <rect x="48" y="212" width="220" height="44" rx="8" fill="#2563eb"/>
  <text x="72" y="239" fill="#ffffff" font-family="Segoe UI, sans-serif" font-size="15" font-weight="600">Apply Partial Credit</text>
  <rect x="48" y="286" width="740" height="92" rx="8" fill="#052e16" stroke="#22c55e"/>
  <text x="68" y="322" fill="#86efac" font-family="Segoe UI, sans-serif" font-size="15">Verified: C# Settlement API emitted CreditAppliedEvent -&gt; Python Ledger synced</text>
  <text x="68" y="350" fill="#cbd5e1" font-family="Segoe UI, sans-serif" font-size="13">HTTP 200 OK • Ledger row id=991042 • Outbox processed in 42ms</text>
</svg>`;

export function seedDemoSession(store: SessionStore, workspacePath?: string): DevBriefSession {
  const sessionId = 'PBI-48210';
  const now = new Date().toISOString();

  const beforeImg = store.saveAssetBuffer(sessionId, 'invoice-before', '.svg', DEMO_BEFORE_SVG);
  const afterImg = store.saveAssetBuffer(sessionId, 'invoice-after', '.svg', DEMO_AFTER_SVG);

  const session: DevBriefSession = {
    id: sessionId,
    title: 'Support Partial Credit Memos across Python Billing and new C# Settlement API',
    pbiId: 'PBI-48210',
    pbiUrl: resolveWorkItemUrl('PBI-48210', undefined, store.getConfig()),
    workspacePath: workspacePath || process.cwd(),
    phase: 'review',
    createdAt: now,
    updatedAt: now,
    specApprovedAt: now,
    humanNotes:
      'Before opening PR: double-check staging erp_export_map migration order and confirm QA can test two sequential partial credits on the same invoice.',
    activityLog: [
      { ts: now, actor: 'agent', summary: 'Attached Before/After portal screenshots & Billing DB SQL proof' },
      { ts: now, actor: 'agent', summary: 'Published 3 Decision-First review cards (including C# -> Python Stack Bridge)' },
      { ts: now, actor: 'human', summary: 'Approved Context, Open Questions, and 2 Blast Radius invariants' },
      { ts: now, actor: 'agent', summary: 'Created PBI-48210 onboarding briefing with AS-IS/TO-BE diagrams' },
    ],
    overview: {
      tldr: 'Adds support for crediting part of an invoice via a Partial Credit Memo. Requests enter the new C# Settlement API, persist atomically using the Outbox pattern, and asynchronously recalculate the balance in the existing Python Billing Worker.',
      businessGoal: 'Customer support needs to issue partial fee adjustments without voiding and re-issuing entire invoices, which currently breaks accounting reconciliation.',
      whyNow: 'A major B2B customer migrates to the new billing platform next sprint and is blocked without partial credit support.',
      affectedServices: [
        'repos/settlement-api (C#)',
        'repos/billing-worker (Python)',
        'repos/portal-web (React)',
        'repos/erp-sync-job (Python)',
        'repos/notification-service (Python)',
        'repos/shared-event-contracts (JSON Schema)',
      ],
      relevantDocs: [
        { path: 'docs/specs/invoicing-lifecycle.md', startLine: 1, endLine: 95, note: 'Invoice statuses and valid state transitions' },
        { path: 'docs/architecture/event-contracts.md', startLine: 40, endLine: 112, note: 'RabbitMQ event payload contracts' },
      ],
      asIsMermaid: `flowchart LR
  UI["Portal UI"] -->|"POST /credits (full only)"| PY["billing-worker (Python)"]
  PY -->|"UPDATE invoices SET status=CREDITED"| DB[("Billing DB")]
  PY -.->|"422 if amount != total"| UI`,
      toBeMermaid: `flowchart LR
  UI["Portal UI"] -->|"POST /v2/credits (partial ok)"| CS["settlement-api (C#)"]
  CS -->|"TX: insert credit + Outbox"| SDB[("Settlement DB")]
  CS -->|"CreditAppliedEvent (RabbitMQ)"| PY["billing-worker (Python)"]
  PY -->|"recalc balance_due & status"| DB[("Billing DB")]`,
      updatedAt: now,
    },
    walkthrough: [
      {
        id: 'step-1',
        order: 1,
        title: 'Entry point: why requests now hit C# Settlement API instead of Python',
        service: 'repos/settlement-api',
        simpleExplanation:
          'Previously all credit logic lived inside the Python billing-worker, but financial write operations are moving into the dedicated C# settlement-api. When an agent clicks "Apply Partial Credit", the UI sends the amount and invoiceId to the new C# endpoint, which checks that the amount does not exceed Balance Due and records the credit.',
        whyItMatters:
          'If validation only ran on the frontend or missed concurrent clicks, two simultaneous requests could credit more than the invoice total and drive the balance negative.',
        technicalDetails:
          'CreditsController dispatches ApplyCreditCommand via MediatR, enforces IdempotencyKey, and runs an EF Core transaction guarded by optimistic concurrency (RowVersion).',
        codeRefs: [
          { path: 'repos/settlement-api/Controllers/CreditsController.cs', startLine: 28, endLine: 74, symbol: 'ApplyPartialCredit' },
        ],
        relatedTerms: ['Partial Credit Memo', 'IdempotencyKey', 'Outbox'],
        humanUnderstood: true,
      },
      {
        id: 'step-2',
        order: 2,
        title: 'How C# reliably hands off the event to Python via Outbox',
        service: 'repos/settlement-api',
        simpleExplanation:
          'Instead of publishing directly to RabbitMQ right after writing to SQL, the C# service inserts a CreditAppliedEvent row into an Outbox table inside the exact same database transaction. A background worker reads that table and publishes to RabbitMQ. Cause and effect: if the broker blips, database state and events never drift out of sync.',
        whyItMatters:
          'Guarantees Python eventually receives the event, but also means at-least-once delivery — so the Python consumer MUST safely ignore duplicate deliveries.',
        technicalDetails:
          'Uses OutboxMessage entity in SettlementDbContext; a hosted BackgroundService publishes batches of 50 messages every 2 seconds.',
        codeRefs: [
          { path: 'repos/settlement-api/Infrastructure/OutboxPublisher.cs', startLine: 15, endLine: 68, symbol: 'PublishBatchAsync' },
        ],
        relatedTerms: ['Outbox', 'IdempotencyKey'],
        humanUnderstood: false,
      },
      {
        id: 'step-3',
        order: 3,
        title: 'What changes inside the existing Python billing-worker',
        service: 'repos/billing-worker',
        simpleExplanation:
          'The Python worker consumes CreditAppliedEvent, checks credit_id to make sure it has not been applied yet, subtracts the credit from balance_due, and transitions the invoice to PARTIALLY_CREDITED (if balance > 0) or CREDITED (if balance == 0).',
        whyItMatters:
          'Legacy reporting and the nightly ERP reconciliation job still read the invoices table in Billing DB — so Python remains the reporting source of truth during migration.',
        technicalDetails:
          'Added handle_credit_applied in consumers/credit_consumer.py; applied_credits table enforces UNIQUE(credit_id) for idempotency.',
        codeRefs: [
          { path: 'repos/billing-worker/app/consumers/credit_consumer.py', startLine: 42, endLine: 110, symbol: 'handle_credit_applied' },
        ],
        relatedTerms: ['Partial Credit Memo', 'Balance Due'],
        humanUnderstood: false,
      },
    ],
    glossary: [
      {
        term: 'Partial Credit Memo',
        shortDef: 'A credit adjustment reducing an issued invoice without voiding the entire invoice.',
        beginnerExplanation:
          'An accounting record that lowers the payable balance on an existing invoice by a specified amount (e.g., -$300 off $1,250) while preserving the original invoice trail.',
        analogy: 'Like refunding one item on a receipt while keeping the rest of the order active.',
        whereUsed: 'settlement-api, billing-worker, portal-web',
      },
      {
        term: 'Outbox',
        shortDef: 'Pattern for guaranteed event delivery via a table written in the same DB transaction.',
        beginnerExplanation:
          'Instead of a DB commit plus a separate network call to the message broker (where one can fail), both business data and the outgoing event are written in one SQL transaction. A background relay later forwards rows to RabbitMQ.',
        analogy: 'In Python: writing a row to an outbox_events table inside `with session.begin():` instead of calling `celery.delay()` directly inside the HTTP handler.',
        whereUsed: 'repos/settlement-api/Infrastructure/OutboxPublisher.cs',
      },
      {
        term: 'IdempotencyKey',
        shortDef: 'Unique client-generated key preventing duplicate charges/credits on retries.',
        beginnerExplanation:
          'The client attaches a UUID per user click. If the network drops and the request is retried, the server recognizes the key and returns the original outcome instead of creating a second credit.',
        analogy: 'Like `INSERT ... ON CONFLICT DO NOTHING` keyed by `request_id`.',
        whereUsed: 'X-Idempotency-Key header in settlement-api',
      },
      {
        term: 'Balance Due',
        shortDef: 'Remaining unpaid amount on an invoice after payments and credits.',
        beginnerExplanation:
          'Calculated as `total_amount - paid_amount - credited_amount`. Must never drop below 0.',
        whereUsed: 'Billing DB -> invoices table',
      },
    ],
    blastRadius: [
      {
        id: 'br-1',
        service: 'repos/billing-worker',
        area: 'Nightly ERP Export Job',
        riskLevel: 'critical',
        howItCurrentlyWorks: 'Exports invoices with status IN (PAID, CREDITED). PARTIALLY_CREDITED did not exist before.',
        whatCouldBreak: 'If the ERP export skips or crashes on the new status, finance reconciliation will miss partially credited invoices.',
        invariant: 'PARTIALLY_CREDITED invoices MUST be exported to ERP with net_amount = balance_due without breaking the parser.',
        dbOrApiEvidence: 'Verified in staging DB: erp_export_map uses an explicit status whitelist — PARTIALLY_CREDITED must be added.',
        codeRefs: [{ path: 'repos/billing-worker/app/jobs/erp_export.py', startLine: 88, endLine: 134 }],
        humanApproved: true,
      },
      {
        id: 'br-2',
        service: 'repos/billing-worker',
        area: 'Existing 100% Full Credit Flow',
        riskLevel: 'high',
        howItCurrentlyWorks: 'Crediting 100% transitions the invoice to CREDITED and triggers a final credit-memo PDF email.',
        whatCouldBreak: 'Refactoring the handler could break PDF generation for full credits or mistakenly send a final PDF on partial credits.',
        invariant: 'Full credit (balance_due == 0) still moves to CREDITED and sends the final PDF; partial credit does NOT send the final PDF.',
        codeRefs: [{ path: 'repos/billing-worker/app/services/notifications.py', startLine: 12, endLine: 48 }],
        humanApproved: true,
      },
    ],
    openQuestions: [
      {
        id: 'oq-1',
        question: 'Can multiple partial credit memos be applied sequentially to the same invoice?',
        context: 'The PBI describes a single partial credit, but the DB schema does not restrict multiple credits per invoice.',
        agentDefaultAssumption: 'Yes — allow multiple partial credits as long as cumulative credited_amount <= total_amount.',
        options: [
          'Yes, allow multiple until balance reaches 0',
          'No, maximum one credit memo per invoice',
        ],
        impact: 'Affects the UNIQUE index in Settlement DB and remaining-balance validation.',
        humanAnswer: 'Yes, allow multiple until balance reaches 0',
        answeredAt: now,
      },
    ],
    reviewCards: [
      {
        id: 'rev-1',
        title: 'Optimistic Concurrency & Outbox Transaction in C# Settlement API',
        category: 'new_stack_bridge',
        risk: 'critical',
        service: 'repos/settlement-api',
        stack: 'C# / .NET 8 (EF Core)',
        summary: 'CreditMemo and OutboxMessage are persisted in one SaveChangesAsync() call guarded by RowVersion against concurrent requests.',
        beforeBehavior: '/v2/credits did not exist; partial credits failed with HTTP 422.',
        afterBehavior: 'Concurrent requests on the same invoice cannot over-credit balance_due; the conflicting request returns 409 Conflict for safe retry.',
        whyAgentChoseThis: 'Chose EF Core optimistic concurrency (ConcurrencyToken) over pessimistic SELECT FOR UPDATE to avoid holding long Postgres row locks under burst traffic.',
        stackBridgeNote:
          'Python / SQLAlchemy mental model: `DbContext` in EF Core maps to `AsyncSession`. Calling `SaveChangesAsync()` automatically wraps all tracked inserts (`CreditMemo` + `OutboxMessage`) in a single atomic transaction just like `async with session.begin():`. `DbUpdateConcurrencyException` is the equivalent of `StaleDataError` with `version_id_col`.',
        diffs: [
          {
            filePath: 'repos/settlement-api/Handlers/ApplyCreditHandler.cs',
            startLine: 44,
            language: 'csharp',
            snippet: `+ if (cmd.Amount <= 0 || cmd.Amount > invoice.BalanceDue)
+     return Result.Fail("Credit exceeds remaining balance");
+
+ invoice.ApplyCredit(cmd.Amount);
+ _db.CreditMemos.Add(memo);
+ _db.OutboxMessages.Add(OutboxMessage.From(new CreditAppliedEvent(memo.Id, invoice.Id, cmd.Amount)));
+ await _db.SaveChangesAsync(ct); // single atomic SQL transaction`,
          },
        ],
        codeRefs: [{ path: 'repos/settlement-api/Handlers/ApplyCreditHandler.cs', startLine: 44, endLine: 68 }],
        humanVerdict: 'pending',
        updatedAt: now,
      },
      {
        id: 'rev-2',
        title: 'Updated status whitelist in nightly ERP export (Python)',
        category: 'business_logic',
        risk: 'high',
        service: 'repos/billing-worker',
        stack: 'Python',
        summary: 'Added PARTIALLY_CREDITED to the export filter and updated net_amount calculation.',
        beforeBehavior: 'Only PAID and CREDITED were exported; net_amount used total_amount.',
        afterBehavior: 'PARTIALLY_CREDITED is exported with net_amount = balance_due.',
        whyAgentChoseThis: 'Directly enforces approved invariant br-1 so accounting exports stay accurate.',
        diffs: [
          {
            filePath: 'repos/billing-worker/app/jobs/erp_export.py',
            startLine: 91,
            language: 'python',
            snippet: `- EXPORTABLE_STATUSES = {"PAID", "CREDITED"}
+ EXPORTABLE_STATUSES = {"PAID", "CREDITED", "PARTIALLY_CREDITED"}
  ...
- net_amount = invoice.total_amount if invoice.status == "PAID" else Decimal("0.00")
+ net_amount = invoice.balance_due if invoice.status != "CREDITED" else Decimal("0.00")`,
          },
        ],
        codeRefs: [{ path: 'repos/billing-worker/app/jobs/erp_export.py', startLine: 91, endLine: 112 }],
        humanVerdict: 'pending',
        updatedAt: now,
      },
      {
        id: 'rev-3',
        title: 'C# DTOs, mappings, and DI registration (boilerplate)',
        category: 'boilerplate',
        risk: 'low',
        service: 'repos/settlement-api',
        stack: 'C# / .NET 8',
        summary: 'Standard Program.cs DI wiring, request/response records, and FluentValidation rules.',
        afterBehavior: 'Pure plumbing with no business logic — safe to skip during review.',
        diffs: [],
        codeRefs: [{ path: 'repos/settlement-api/Program.cs', startLine: 18, endLine: 34 }],
        humanVerdict: 'approved',
        updatedAt: now,
      },
    ],
    verificationScenarios: [
      {
        id: 'ver-1',
        title: 'Apply -$300 partial credit to $1,250 invoice via local Billing Portal',
        kind: 'feature',
        service: 'portal-web + settlement-api + billing-worker',
        steps: [
          'Start settlement-api, billing-worker, RabbitMQ, and portal-web locally',
          'Open invoice INV-88412 ($1,250.00) and apply a $300.00 partial credit',
          'Verify portal UI, API response, and synced balance in Billing DB',
        ],
        expectedOutcome: 'Status becomes PARTIALLY_CREDITED, Balance Due = $950.00, Billing DB row synced.',
        actualOutcome: 'Verified in browser and DB: Balance Due = $950.00, Outbox delivered in 42ms.',
        status: 'passed',
        evidence: [
          {
            id: 'ev-demo-1',
            kind: 'before_after',
            title: 'Portal UI: Before (HTTP 422) → After (PARTIALLY_CREDITED)',
            description: 'Local browser captures before and after implementing PBI-48210.',
            beforeAssetFile: beforeImg,
            assetFile: afterImg,
            createdAt: now,
          },
          {
            id: 'ev-demo-2',
            kind: 'db_query',
            title: 'Billing DB verification after event consumption',
            content: `SELECT invoice_no, status, total_amount, credited_amount, balance_due
FROM billing.invoices
WHERE invoice_no = 'INV-88412';

-- Result:
-- INV-88412 | PARTIALLY_CREDITED | 1250.00 | 300.00 | 950.00`,
            createdAt: now,
          },
        ],
        humanVerdict: 'pending',
        updatedAt: now,
      },
      {
        id: 'ver-2',
        title: 'Regression: 100% full credit still transitions to CREDITED and sends PDF',
        kind: 'regression',
        service: 'repos/billing-worker',
        linkedBlastRadiusId: 'br-2',
        steps: [
          'Apply a full $500.00 credit memo to invoice INV-88415',
          'Check invoice status and mock SMTP/notification worker log',
        ],
        expectedOutcome: 'Status = CREDITED, Balance Due = $0.00, final PDF queued exactly once.',
        actualOutcome: 'Status = CREDITED, log confirms 1 final_credit_memo.pdf queued.',
        status: 'passed',
        evidence: [
          {
            id: 'ev-demo-3',
            kind: 'log',
            title: 'billing-worker log for full credit regression',
            content: `[INFO] credit_consumer: applied credit_id=cr_9921 invoice=INV-88415 delta=500.00 new_balance=0.00
[INFO] notifications: invoice=INV-88415 reached CREDITED -> queued final_credit_memo.pdf`,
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
        docPath: 'docs/specs/invoicing-lifecycle.md',
        section: 'Invoice Statuses',
        reason: 'Added PARTIALLY_CREDITED status and transition rule to CREDITED when balance_due reaches 0.',
        proposedChange:
          'Add `PARTIALLY_CREDITED` to the status table, update the state transition diagram, and note the ERP export rule.',
        status: 'proposed',
      },
    ],
    feedback: [
      {
        id: 'fb-demo-1',
        targetType: 'walkthrough',
        targetId: 'step-2',
        targetLabel: 'Step 2: Outbox',
        kind: 'explain_simpler',
        message: 'What happens if the Python worker crashes halfway through handling CreditAppliedEvent?',
        createdAt: now,
        status: 'answered',
        agentReply:
          'RabbitMQ will not receive an ACK and will redeliver the same message after a few seconds. Because Python updates the invoice balance and inserts into `applied_credits (UNIQUE credit_id)` inside one SQL transaction, a mid-flight crash rolls back cleanly and the retry applies the credit exactly once.',
        repliedAt: now,
      },
    ],
  };

  store.saveSession(session);

  // Sync glossary into persistent workspace glossary & mark one basic term as already known
  store.syncGlossaryTerms(session.glossary);
  store.setGlossaryTermKnown('Balance Due', true);

  // Seed persistent Living Service Cards so the Services Knowledge Base is immediately rich
  store.upsertServiceCard({
    id: 'settlement-api',
    name: 'settlement-api',
    repoPath: 'repos/settlement-api',
    stacks: ['C# / .NET 8', 'EF Core', 'PostgreSQL', 'RabbitMQ'],
    purpose: 'Financial write service handling credit memos, settlements, and idempotent ledger mutations.',
    keyFlows: [
      'POST /v2/credits -> ApplyCreditHandler -> OutboxMessage -> RabbitMQ',
      'OutboxPublisher BackgroundService polls every 2s in batches of 50',
    ],
    databasesAndTables: ['SettlementDB: credit_memos, outbox_messages, invoice_snapshots'],
    dependsOn: ['PostgreSQL (SettlementDB)', 'RabbitMQ'],
    usedBy: ['portal-web', 'billing-worker (via CreditAppliedEvent)'],
    gotchas: [
      'Requires X-Idempotency-Key header on all write endpoints or returns 400.',
      'Optimistic concurrency uses RowVersion — callers must handle 409 Conflict.',
    ],
    localRunCommand: 'dotnet run --project repos/settlement-api/Settlement.Api.csproj',
    healthUrl: 'http://127.0.0.1:5050/health',
    ownerTeam: 'Payments Platform',
    linkSessionId: sessionId,
  });

  store.upsertServiceCard({
    id: 'billing-worker',
    name: 'billing-worker',
    repoPath: 'repos/billing-worker',
    stacks: ['Python 3.12', 'SQLAlchemy', 'RabbitMQ', 'Celery'],
    purpose: 'Core billing ledger consumer, invoice state machine, PDF notifications, and nightly ERP export.',
    keyFlows: [
      'CreditAppliedEvent consumer -> recalculates balance_due & status',
      'Nightly erp_export.py job -> syncs PAID/CREDITED/PARTIALLY_CREDITED invoices',
    ],
    databasesAndTables: ['BillingDB: invoices, applied_credits (UNIQUE credit_id), erp_export_map'],
    dependsOn: ['PostgreSQL (BillingDB)', 'RabbitMQ', 'SMTP / Notification Service'],
    usedBy: ['ERP Finance Pipeline', 'Reporting BI'],
    gotchas: [
      'erp_export_map has a strict status whitelist — adding any new invoice status requires updating erp_export.py.',
      'Full credit (balance_due == 0) triggers final_credit_memo.pdf; partial credits MUST NOT trigger it.',
    ],
    localRunCommand: 'cd repos/billing-worker && uvicorn app.main:app --port 8001 --reload',
    healthUrl: 'http://127.0.0.1:8001/health',
    ownerTeam: 'Billing Core',
    linkSessionId: sessionId,
  });

  store.upsertServiceCard({
    id: 'portal-web',
    name: 'portal-web',
    repoPath: 'repos/portal-web',
    stacks: ['React', 'TypeScript', 'Vite'],
    purpose: 'Internal operations & customer support billing portal for managing invoices and issuing credits.',
    keyFlows: [
      'Invoice Detail view -> Apply Partial Credit modal -> POST /v2/credits',
    ],
    databasesAndTables: ['None (calls settlement-api and billing-worker APIs)'],
    dependsOn: ['settlement-api', 'billing-worker'],
    usedBy: ['Support & Finance Operations'],
    gotchas: [
      'Always generates a fresh UUID X-Idempotency-Key when the credit modal opens, NOT on retry clicks.',
    ],
    localRunCommand: 'cd repos/portal-web && npm run dev',
    healthUrl: 'http://127.0.0.1:5174',
    ownerTeam: 'Billing UI',
    linkSessionId: sessionId,
  });

  return session;
}
