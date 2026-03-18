# INSPIRE — Updated PRD: MVP Completion Plan
**Version:** 2.0
**Date:** March 19, 2026
**Author:** Todd (with Claude Code)
**Status:** Active — 5-Day Execution Plan

---

## 1. Executive Summary

INSPIRE is USDV Capital's unified loan origination system — a single Next.js 16 codebase serving three subdomains (borrow, inspire, upload). In 9 development sessions spanning March 13–18, 2026, the platform was built from a Replit prototype to a production-grade system deployed on Vercel.

**What's been built is impressive:** a fully functional borrower intake pipeline (Quick App → Pre-Approval → Full App), deal sizing engine, CRS Credit vendor integrations (14 products), Google Drive document management, Kanban pipeline, task tracking, audit logging, and analytics. The platform is live and operational.

**What's missing is the revenue layer:** a loan cannot currently progress from "application received" to "term sheet signed" to "deposit collected" without manual off-platform work. This gap is the sole blocker preventing INSPIRE from being a complete MVP.

The remaining work — pricing engine, quote generation, term sheet e-sign, deposit collection, and AI underwriting — is substantial but highly executable with AI-assisted development.

---

## 2. Current State of the App

### 2.1 What Works End-to-End

| Workflow | Status | Notes |
|----------|--------|-------|
| Borrower applies (Quick App → Pre-Approval → Full App) | ✅ Complete | 3-tier flow, auto-scoring, magic link auth |
| Deal auto-created on application submission | ✅ Complete | Linked to Kanban pipeline |
| Ops team reviews + sizes deal | ✅ Complete | Borrower classification + leverage matrices |
| Vendor reports ordered (CRS — 14 products) | ✅ Complete | One-click, auto-extract, branded PDFs |
| Documents collected + organized (Google Drive) | ✅ Complete | Checklist, upload tokens, auto-classification |
| Pipeline Kanban (8 stages) | ✅ Complete | Drag-and-drop + SLA tracking |
| Per-deal task management | ✅ Complete | 6 categories, 4 priorities, overdue detection |
| Full audit trail (field-level diffs) | ✅ Complete | All edits logged |
| Analytics dashboard | ✅ Complete | 8 charts: funnel, volume, distributions |
| Cron jobs (4 scheduled tasks) | ✅ Complete | Cleanup, health check, summary email |

### 2.2 What Is Missing (MVP Gaps)

| Feature | Priority | Blocking What |
|---------|----------|--------------|
| **Pricing Engine** (RTL + DSCR rate matrices + LLPAs) | P0 | Quote generation |
| **Quote Generation** (ops creates/sends quote) | P0 | Revenue |
| **Quote UI** (ops-side — draft, review, send) | P0 | Revenue |
| **Term Sheet PDF** (branded, all loan terms) | P0 | E-sign |
| **Dropbox Sign integration** (borrower e-signs term sheet) | P0 | Deposit |
| **Stripe deposit collection** (good-faith deposit) | P0 | Deal commitment |
| **Borrower quote portal** (view + accept quote in My Applications) | P0 | Borrower UX |
| **Quote email notifications** (quote ready, sign request, deposit) | P1 | Borrower flow |
| **AI underwriting analysis** (red/yellow/green flags via OpenClaw) | P1 | Underwriter efficiency |
| **Automated credit memo** (PDF generated from deal data) | P1 | Closing readiness |
| **Single Source vendor** (appraisals, title, flood — manual for now) | P2 | Diligence automation |
| **Partner portal** (currently a stub) | P3 | Broker channel |
| **Inbox** (central message triage) | P3 | Operational convenience |

### 2.3 Database Tables Status

| Table | Status |
|-------|--------|
| quick_applications | ✅ |
| preapproval_applications | ✅ (legacy view only) |
| full_applications | ✅ |
| deals | ✅ |
| tasks | ✅ |
| documents | ✅ |
| upload_tokens | ✅ |
| checklist_items | ✅ |
| checklist_requests | ✅ |
| vendor_reports | ✅ |
| admin_users + sessions | ✅ |
| borrower_sessions | ✅ |
| activity_logs + cron_job_runs | ✅ |
| **quotes** | ❌ Missing |
| **term_sheet_signatures** | ❌ Missing |
| **deposits** | ❌ Missing |

---

## 3. Remaining Work — Phased Plan

### Phase A: Pricing Engine + Quote Foundation
*Dependencies: None — pure business logic + DB*

**Goal:** Implement the rate/pricing engine for all loan types and create the data layer for quotes.

**Scope:**
1. `src/lib/pricing.ts` — Rate calculation engine
   - RTL pricing (Fix & Flip, Bridge, Ground-Up): base rate by loan type + adjustments for credit, experience, LTV, loan size, property type
   - DSCR pricing: Eastview matrix (base spread → coupon → LLPAs by FICO/LTV/DSCR/property type/prepay structure)
   - Points calculation (origination + broker)
   - Output: `{ rate, points, lenderFee, totalOriginationCost, monthlyPayment, estimatedCashToClose }`
2. Database migration: `quotes` table
   - Fields: id, dealId, status (draft/sent/accepted/expired/withdrawn), loanType, loanAmount, rate, points, term, structure (IO/amort), prepayPenalty, lenderFee, expiresAt, sentAt, acceptedAt, notes, createdBy, createdAt
3. `src/app/api/admin/quotes/route.ts` — CRUD for quotes
   - POST create (with pricing engine auto-calculation)
   - GET list by dealId
   - PATCH update (status changes, manual overrides)
   - DELETE
4. Wire pricing engine into the Deal Sizing tab (auto-calculate suggested rate alongside deal sizing output)

---

### Phase B: Quote UI (Operations Side)
*Dependencies: Phase A*

**Goal:** Ops team can create, review, edit, and send quotes from the loan detail page.

**Scope:**
1. New **Quotes tab** on the 8-tab Loan Detail page
   - Show active quote card (if exists): rate, points, term, expiry, status
   - "Create Quote" button → opens quote builder form
   - Quote history (past quotes, status timeline)
2. Quote builder form (ops-side)
   - Auto-populates from deal sizing + pricing engine
   - Manual override fields: rate, points, term, structure, prepay, lenderFee, notes
   - Expiry selector (default: 5 business days)
   - "Save Draft" + "Send to Borrower" actions
3. Quote status badges: Draft → Sent → Accepted / Expired / Withdrawn
4. Send quote action: marks as Sent, triggers email notification to borrower

---

### Phase C: Term Sheet PDF + Dropbox Sign
*Dependencies: Phase B*

**Goal:** Auto-generate a branded term sheet PDF and route it to Dropbox Sign for borrower e-signature.

**Scope:**
1. `src/lib/pdf/term-sheet.tsx` — Term sheet PDF template (@react-pdf/renderer)
   - USDV branded header + logo
   - Loan summary: borrower, property, loan type, amount, rate, points, term, structure
   - Full terms: payment schedule, prepayment, fees, conditions precedent, expiry
   - Signature block (name, date, "I accept the terms")
2. `src/lib/dropbox-sign.ts` — Dropbox Sign API client
   - Create signature request (send to borrower email)
   - Webhook handler: `POST /api/webhooks/dropbox-sign` — captures signed event → updates quote status to Accepted
   - Download signed copy URL
3. `src/app/api/admin/quotes/[id]/send-term-sheet/route.ts`
   - Generates term sheet PDF
   - Creates Dropbox Sign signature request
   - Stores signature request ID on quote record
   - Updates quote status to "Sent"
4. Signature status visible on Quotes tab (Pending Signature / Signed / Declined)
5. Database: add `signatureRequestId`, `signatureStatus`, `signedAt` to quotes table

---

### Phase D: Stripe Deposit + Borrower Quote Portal
*Dependencies: Phase C*

**Goal:** After signing, borrower pays good-faith deposit. Borrower can view and act on quotes in their portal.

**Scope:**
1. `src/lib/stripe.ts` — Stripe client
   - Create payment link (or checkout session) for deposit
   - Webhook handler: `POST /api/webhooks/stripe` — captures payment → marks deposit received, auto-advances deal to "Quote" stage
2. Database: `deposits` table — dealId, quoteId, stripePaymentIntentId, amount, status, paidAt
3. Borrower-facing quote view in `/my-applications`
   - Quote summary card (rate, term, amount, expiry)
   - "View Term Sheet" button (opens Dropbox Sign signing link)
   - "Pay Deposit" button (redirects to Stripe checkout)
   - Status: "Quote Sent" → "Pending Signature" → "Signed — Awaiting Deposit" → "Deposit Received"
4. Email notifications (Resend):
   - Quote ready: "Your loan quote is ready — review your terms"
   - Signature request: "Please sign your term sheet" (with Dropbox Sign link)
   - Deposit confirmation: "Deposit received — your deal is in underwriting"
5. Ops dashboard: deposit status visible on Quotes tab + deal card in pipeline

---

### Phase E: AI Underwriting Analysis + Credit Memo
*Dependencies: Phases A-D complete, but can be built in parallel after Phase A*

**Goal:** Automate underwriting analysis with red/yellow/green flags and generate an investor-ready credit memo.

**Scope:**
1. `src/lib/underwriting-agent.ts` — OpenClaw agent client
   - Compile deal data: borrower info, credit scores, deal sizing output, pricing, checklist status, vendor report summaries
   - Call underwriting agent via OpenClaw API
   - Parse response: array of flags `{ category, severity, description, recommendation }`
   - Flag categories: Borrower Eligibility, Property Eligibility, Loan Parameters, Documentation, Valuation, Title
   - Severity: RED (deal killer), YELLOW (exception needed), GREEN (confirmed compliant)
2. `src/app/api/admin/loans/[id]/analyze/route.ts`
   - Trigger analysis (manual button + auto-trigger on checklist completion)
   - Store flags in deals table (JSONB column `uwFlags`)
   - Store credit memo PDF URL in deals table
3. **Underwriting tab** on Loan Detail page
   - Flag dashboard: grouped by severity, with descriptions + recommendations
   - Exception tracker: list of YELLOW/RED flags that need investor approval
   - "Re-analyze" button
   - Credit memo PDF download link
4. `src/lib/pdf/credit-memo.tsx` — Credit memo PDF template
   - Deal summary (borrower, property, loan structure)
   - Borrower profile (credit, experience, background)
   - Property analysis (as-is value, ARV, market context)
   - Deal economics (LTV, LTC, DSCR, payment analysis)
   - Risk flags + mitigants
   - Recommendation: Approve / Approve with Conditions / Decline
5. Credit memo auto-generation triggered when all critical checklist items are marked complete

---

## 4. 5-Day Execution Plan

> **Assumption:** AI-assisted development. Each day = 6-8 focused hours with Claude Max. Tasks that would take a human dev 2 days take 2-4 hours here.

---

### Day 1 — Pricing Engine + Quote Data Layer
**Phase A**

| # | Task | Est. Time |
|---|------|-----------|
| A1 | Read Phase 3-4 PRD pricing sections fully; implement `src/lib/pricing.ts` — RTL pricing (rate + points calc) | 2h |
| A2 | Extend `src/lib/pricing.ts` — DSCR pricing with Eastview matrix (LLPAs by FICO, LTV, DSCR, property type, prepay) | 1.5h |
| A3 | DB migration: add `quotes` table (Drizzle schema + `drizzle-kit push`) | 30m |
| A4 | `POST /api/admin/quotes` — create quote (runs pricing engine, stores result) | 45m |
| A5 | `GET /api/admin/quotes?dealId=` — list quotes for a deal | 30m |
| A6 | `PATCH /api/admin/quotes/[id]` — update status + fields | 30m |
| A7 | Wire pricing output into Deal Sizing tab — show "Suggested Rate" card alongside deal sizing output | 1h |
| A8 | Update DEVELOPMENT-LOG.md | 15m |

**End of Day 1:** Pricing engine live, quote records can be created via API, ops can see suggested rate on deal sizing tab.

---

### Day 2 — Quote UI (Operations Side)
**Phase B**

| # | Task | Est. Time |
|---|------|-----------|
| B1 | Add "Quotes" tab to the 8-tab Loan Detail page (tab nav + placeholder) | 30m |
| B2 | Quote builder form: auto-populated from deal sizing, manual override fields, expiry picker | 1.5h |
| B3 | "Save Draft" action — creates/updates quote record, shows quote card | 45m |
| B4 | Active quote card component — shows rate, points, term, status badge, expiry countdown | 45m |
| B5 | "Send to Borrower" action — marks quote as Sent, triggers email (Resend template) | 45m |
| B6 | Quote history list — past quotes with status + timestamps | 30m |
| B7 | Quote status badges + state machine enforcement (can't send expired, can't edit sent) | 30m |
| B8 | Activity log entries for quote actions | 30m |
| B9 | Update DEVELOPMENT-LOG.md | 15m |

**End of Day 2:** Ops team can create, review, and send quotes entirely within INSPIRE. Quote sent email fires.

---

### Day 3 — Term Sheet PDF + Dropbox Sign
**Phase C**

| # | Task | Est. Time |
|---|------|-----------|
| C1 | `src/lib/pdf/term-sheet.tsx` — branded term sheet PDF template (@react-pdf/renderer): header, loan summary, full terms, signature block | 2h |
| C2 | `src/lib/dropbox-sign.ts` — Dropbox Sign API client (create signature request, get status, download signed doc) | 1h |
| C3 | `POST /api/admin/quotes/[id]/send-term-sheet` — generate PDF, create signature request, store signature ID on quote | 1h |
| C4 | `POST /api/webhooks/dropbox-sign` — receive signed event, update quote status to Accepted, log activity | 45m |
| C5 | DB: add `signatureRequestId`, `signatureStatus`, `signedAt` to quotes table (migration) | 20m |
| C6 | Signature status display on Quotes tab: Pending Signature / Signed / Declined | 30m |
| C7 | "Send Term Sheet" button on Quotes tab (only visible when quote is in Sent status) | 30m |
| C8 | Test full flow: create quote → send → generate term sheet → initiate signature | 30m |
| C9 | Update DEVELOPMENT-LOG.md | 15m |

**End of Day 3:** Term sheets generated, sent to borrower for e-signature, signature status tracked in INSPIRE.

---

### Day 4 — Stripe Deposit + Borrower Quote Portal
**Phase D**

| # | Task | Est. Time |
|---|------|-----------|
| D1 | `src/lib/stripe.ts` — Stripe client: create checkout session for deposit, retrieve session status | 45m |
| D2 | DB migration: `deposits` table (dealId, quoteId, stripeSessionId, amount, status, paidAt) | 20m |
| D3 | `POST /api/admin/quotes/[id]/request-deposit` — create Stripe checkout session, store on deposit record | 45m |
| D4 | `POST /api/webhooks/stripe` — capture checkout.session.completed → update deposit status, auto-advance deal stage to Quote | 45m |
| D5 | Deposit status on Quotes tab (amount, date paid, Stripe link) | 30m |
| D6 | Borrower portal — quote view in `/my-applications` detail page: quote card, term sheet link, deposit CTA | 1.5h |
| D7 | Email: "Your quote is ready" (Resend template, sent on quote send) | 30m |
| D8 | Email: "Deposit received — you're in underwriting" (Resend template, sent on Stripe webhook) | 30m |
| D9 | End-to-end test: quick app → full app → deal sizing → quote → term sheet signed → deposit paid → pipeline stage advanced | 45m |
| D10 | Update DEVELOPMENT-LOG.md | 15m |

**End of Day 4:** Full revenue loop is closed. A borrower can apply, receive a quote, sign a term sheet, and pay a deposit — all within INSPIRE. Deal automatically advances in the pipeline.

---

### Day 5 — AI Underwriting Analysis + Credit Memo + Polish
**Phase E + Cleanup**

| # | Task | Est. Time |
|---|------|-----------|
| E1 | `src/lib/underwriting-agent.ts` — compile deal data payload (borrower, credit, sizing, vendor reports, checklist), call OpenClaw underwriting agent, parse flag response | 1.5h |
| E2 | `POST /api/admin/loans/[id]/analyze` — trigger analysis, store flags in deals.uwFlags JSONB, log to activity | 45m |
| E3 | Add "Underwriting" tab to Loan Detail — flag dashboard (grouped by severity: RED, YELLOW, GREEN) | 1h |
| E4 | Exception tracker on Underwriting tab — list YELLOW/RED flags that need investor approval, with status (Pending / Approved / Waived) | 45m |
| E5 | "Re-analyze" button + auto-trigger when checklist reaches 100% critical items complete | 30m |
| E6 | `src/lib/pdf/credit-memo.tsx` — credit memo PDF: deal summary, borrower profile, property analysis, economics, flags, recommendation | 1.5h |
| E7 | Credit memo generation endpoint + download link on Underwriting tab | 30m |
| E8 | Polish pass: fix any broken flows from Days 1-4, clean up edge cases | 45m |
| E9 | Update DEVELOPMENT-LOG.md + EXECUTIVE-SUMMARY.md + HANDOFF.md | 30m |

**End of Day 5:** INSPIRE is a complete, fully functional MVP. Every phase of the loan lifecycle from intake to commitment is handled within the platform. Underwriters have AI-generated flags and a credit memo.

---

## 5. What "MVP Complete" Looks Like

When Days 1-5 are done, a loan can travel this entire path inside INSPIRE without any manual off-platform work:

```
Borrower Applies (Quick App)
        ↓
Pre-Approval Decision (auto-scored)
        ↓
Full Application Submitted
        ↓
Deal Created in Pipeline (auto)
        ↓
Ops Sizes Deal (deal-sizing.ts + pricing.ts)
        ↓
Vendor Reports Ordered (CRS — 14 products)
        ↓
Documents Collected (checklist + Google Drive)
        ↓
AI Underwriting Analysis (flags + credit memo)
        ↓
Quote Created + Sent to Borrower (ops)
        ↓
Term Sheet Generated + Signed (Dropbox Sign)
        ↓
Good-Faith Deposit Paid (Stripe)
        ↓
Deal Moves to Underwriting Stage (auto)
        ↓
Processing → Underwriting → Closing → Funded
```

---

## 6. Out of Scope for MVP (Post-Launch)

These are real features but not required for a loan to close:

| Feature | Phase | Why Deferred |
|---------|-------|-------------|
| Partner portal | 10 | No broker channel active yet |
| Inbox / message triage | 10 | Email + phone works for now |
| Single Source vendor integration (appraisals, title, flood) | 5 | Manual process sufficient for MVP volume |
| Automated appraisal ordering | 5 | Ordered manually through Single Source |
| OpenClaw autonomous agent actions | Various | Agents assist, not act autonomously, at MVP |
| Mobile app | N/A | Not scoped |
| Investor portal | N/A | Not scoped |

---

## 7. Tech Stack Quick Reference

| Layer | Tech | Key Notes |
|-------|------|-----------|
| Framework | Next.js 16 App Router + React 19 | Hostname middleware routes subdomains |
| Database | Supabase PostgreSQL + Drizzle ORM | `prepare: false` required for pooler |
| UI Components | @base-ui/react (NOT Radix) | No `asChild`, different callback signatures |
| Forms | react-hook-form + Zod v4 | Zod v4: `{ message: "..." }` syntax |
| PDF | @react-pdf/renderer (server-side) | Works on Vercel — no browser needed |
| Email | Resend SDK | borrow.usdvcapital.com domain |
| Themes | Tailwind v4 + 9 oklch themes | Defined in globals.css, no tailwind.config.ts |
| E-Sign | Dropbox Sign API | NEW — add `DROPBOX_SIGN_API_KEY` env var |
| Payments | Stripe | NEW — add `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` env vars |
| AI | OpenClaw (VPS2 port 18789) | 9 agents configured, GPT-5.x models |
| Hosting | Vercel (prod) + VPS2 (agents/dev) | GitHub → Vercel auto-deploy |

### New Environment Variables Required (Days 3-4)
```
DROPBOX_SIGN_API_KEY          # Dropbox Sign API key
DROPBOX_SIGN_WEBHOOK_SECRET   # For webhook verification
STRIPE_SECRET_KEY             # Stripe secret key
STRIPE_PUBLISHABLE_KEY        # Stripe publishable key (client-side)
STRIPE_WEBHOOK_SECRET         # For webhook signature verification
STRIPE_DEPOSIT_AMOUNT_CENTS   # Default deposit amount (e.g., 50000 = $500)
```

---

## 8. Key Risks & Mitigations

| Risk | Likelihood | Mitigation |
|------|-----------|------------|
| Dropbox Sign API complexity (signature request + webhook) | Medium | Use official Node SDK; test with sandbox account first |
| Stripe webhook signature verification in Next.js | Low | Use `stripe.webhooks.constructEvent()` + raw body buffer |
| Credit memo PDF rendering performance on Vercel | Low | @react-pdf/renderer works server-side; pre-generate on demand, cache URL |
| OpenClaw agent prompt engineering for flag generation | Medium | Start with structured JSON schema for flag output; iterate on prompt |
| CRS sandbox rate limiting (error CRS114) | High | Switch to production CRS credentials before testing Day 4-5 flows |
| Quote expiry edge cases (expired before signed) | Low | Cron job to auto-expire quotes (add to existing cron runner) |

---

*Last updated: March 19, 2026*
