# StratOS — Diagnostic Intelligence Platform

> Automates the **APR Framework** (Assess → Predict → Recommend) for management consultants diagnosing vendors, clients, departments, and markets.

---

## Live demo

**URL:** https://stratos-predictive-consulting.vercel.app/  
**Credentials:** `admin@stratos.dev` / `Admin@12345`

---

## What it does

A consultant picks an entity (vendor, client, department), submits health scores across framework dimensions (SWOT, PESTEL, Porter's Five Forces, or Custom Audit), and the system automatically:

1. **Assesses** — weighted composite health score from configurable dimensions  
2. **Predicts** — 3-period moving average detects deterioration trends; non-linear risk formula extrapolates financial loss  
3. **Recommends** — generates audit blueprints with ROI projections; tracks recovery velocity after resolution

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    React 18 Frontend                     │
│                                                          │
│  RTK Query ──── transformResponse ──── 4-tag invalidation│
│  Framer Motion ── page transitions ── AnimatePresence    │
│  MUI v5 ──── dark theme ──── custom DataGrid columns     │
└────────────────────┬────────────────────────────────────┘
                     │ JWT Bearer
┌────────────────────▼────────────────────────────────────┐
│                  Express.js API                          │
│                                                          │
│  5-layer security ──── rate limiting ──── orgId scoping  │
│  predictEngine ──── moving average ──── loss formula     │
│  aiAdapter ──── OpenAI / Anthropic / Gemini / mock       │
│  auditScheduler ──── node-cron overdue detection         │
│  Winston logging ──── structured audit trail             │
└────────────────────┬────────────────────────────────────┘
                     │ Mongoose / $lookup / $facet
┌────────────────────▼────────────────────────────────────┐
│                  MongoDB Atlas                           │
│                                                          │
│  AssessmentNode ── AssessmentHistory ── AuditLog         │
│  Benchmark ──── Notification ──── User                   │
│  Indexes on: orgId, nodeId, createdAt, isCorruptFlag     │
└─────────────────────────────────────────────────────────┘
```

---

## Key technical decisions

### 1. Moving average over single threshold
A vendor at score 38 after one bad quarter is not the same as a vendor declining steadily from 72 → 58 → 44. The predict engine requires 3 data points and calculates both the moving average AND the direction of trend. One bad reading does not corrupt an entity. This prevents false positives that would destroy trust in the system.

### 2. Non-linear loss extrapolation
```
score < 20 → riskMultiplier = 2.0×
score < 40 → riskMultiplier = 1.5×
score ≥ 40 → riskMultiplier = 1.0×

extrapolatedLoss = ((100 - score) / 100) × baseValuation × riskMultiplier
```
The last 20 health points carry twice the financial weight because in real contract structures, scores below 20 trigger breach clauses and penalty provisions.

### 3. Cross-schema RTK invalidation
When an audit is resolved, one mutation invalidates four RTK tag types simultaneously: `['Audit', 'Assessment', 'Notification', 'Dashboard']`. Every component subscribed to any of those tags refetches automatically. The audit card moves to Resolved, the entity card clears its corrupt flag, the dashboard KPI decrements, and the notification badge updates — four UI changes across three pages with zero manual refetch calls.

### 4. OrgId from JWT, not request body
Every database query filters by `req.orgId`, which is extracted from the JWT payload in auth middleware — not from `req.body`. This prevents a user from passing a different org's ID in the request body to access other organizations' data.

### 5. $lookup aggregation to eliminate N+1
The original implementation ran a separate DB query per node to get audit counts. With 1000 nodes that's 1001 queries. The dashboard aggregation uses a single `$lookup` pipeline with `$facet` to return both paginated data and total count in one database hit.

### 6. AI provider abstraction
```
AI_PROVIDER=gemini   → Google Gemini 1.5 Flash (free tier)
AI_PROVIDER=openai   → GPT-4o-mini
AI_PROVIDER=anthropic→ Claude 3 Haiku
AI_PROVIDER=none     → deterministic mock (for demos without API key)
```
The controller calls `generateAssessmentInsight(node)` and never knows which provider is active. Responses are cached on the document for 60 minutes.

---

## Full demo flow

```
1. Login → Command Center (guided empty state on first run)
2. Assessment Nodes → New Assessment
   → Submit Vendor Alpha with score 35, location: Maharashtra
   → Root cause dialog appears (score < 40)
   → Submit → Corruption Detected dialog fires
   → Click "Create audit →"
3. Audit Pipeline opens, entity pre-selected
   → Fill title, set priority Critical
   → Create → Start → Resolve (effectiveness 85)
4. Dashboard KPIs update (RTK 4-tag invalidation)
5. Notifications → CorruptionDetected cleared, Resolved appears
6. Re-assess Vendor Alpha → score 62
7. Inspect → Mini timeline shows 2 dots
8. Re-assess again → score 71
9. MA ACTIVE badge appears (3 data points)
10. Geography → Maharashtra dot visible on map
```

---

## Project structure

```
stratos/
├── server/
│   ├── config/          db, logger, thresholds, validateEnv
│   ├── controllers/     assessments, audits, auth, benchmarks,
│   │                    dashboard, frameworks, notifications
│   ├── middleware/       auth, errorHandler, rateLimiter,
│   │                    security, tenancy, validate
│   ├── models/          AssessmentHistory, AssessmentNode, AuditLog,
│   │                    Benchmark, Notification, User
│   ├── routes/
│   ├── services/        aiAdapter, auditScheduler,
│   │                    notificationService, predictEngine
│   └── data/seed.js
│
└── client/src/
    ├── components/      Header, Sidebar, Navbar, HealthScoreBar,
    │                    CorruptionChip, ErrorState, ValidatedTextField
    ├── hooks/           useToast, useFormValidation
    ├── scenes/          dashboard, nodes, ledger, audits,
    │                    notifications, auth, landing, charts/
    ├── state/           api.js (RTK Query), globalSlice.js
    └── theme/           theme.js, constants.js
```

---

## Security layers

| Layer | Implementation |
|-------|----------------|
| Authentication | JWT (24hr) + refresh tokens (7d), httpOnly cookies |
| Password | bcrypt 12 rounds, account lockout after 5 failures |
| Rate limiting | 100/15min global, 10/15min auth, 30/min writes |
| Input sanitation | NoSQL injection guard (strips `$` and `.` from body) |
| Data isolation | OrgId scoped to JWT — every query filtered server-side |
| Headers | Helmet, HSTS in production, XSS protection |

---

## Tech stack

**Frontend:** React 18, MUI v5, RTK Query, Recharts, Framer Motion, react-hot-toast  
**Backend:** Node.js, Express.js, Mongoose, JWT, bcrypt, Winston, node-cron  
**Database:** MongoDB Atlas  
**AI:** Gemini 1.5 Flash / GPT-4o-mini / Claude 3 Haiku (configurable)  
**Deploy:** Vercel (client) + Render (server)

