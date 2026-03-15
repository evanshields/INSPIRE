# USDV Capital — Executive Technology Summary

**Last Updated:** March 15, 2026 — [see DEVELOPMENT-LOG.md](DEVELOPMENT-LOG.md) for daily updates
**For:** Evan, Todd

---

## The Big Picture

USDV Capital is building an **end-to-end agentic lending platform** — three interconnected systems that find borrowers, engage them, and close loans with minimal human involvement. The goal: 25-50 funded loans/month from a 4-person team + AI agents.

```
┌──────────────┐      ┌──────────────┐      ┌──────────────┐
│    APEX       │      │    ATLAS      │      │   INSPIRE     │
│   (Find)      │ ──── │   (Engage)    │ ──── │   (Fund)      │
│              │      │              │      │              │
│ 35K+ leads   │      │ 5 AI agents  │      │ 10-phase LOS │
│ scored & ICP │      │ email/LinkedIn│      │ AI underwrite│
│ entity mapped│      │ CRM sync     │      │ auto-close   │
└──────────────┘      └──────────────┘      └──────────────┘
     VPS 1                 VPS 1                 VPS 2
     Built ✅              Built ✅          Building 🔨
```

---

## The Three Systems

### APEX — Intelligence & Prospecting (Built, Running on VPS 1)

Finds and scores borrowers at scale before any human contact.

- **35,000+ leads** imported from DataTree (347K mortgages, 134K entities)
- Lead scoring (0-100) with ICP classification: Flipper, Portfolio Builder, Builder/Developer, CRB Student
- Entity mapping — understands ownership structures and relationships
- Enrichment pipeline — email, phone, LinkedIn, AI brief
- Campaign management with pipeline attribution

### ATLAS — Engagement & Orchestration (Built, Running on VPS 1)

Engages borrowers and drives them toward loan applications. Todd's personal command center.

- **5 AI agents** operating 24/7: Atlas (orchestrator), Kit (infrastructure), Scout (research), Sage (analysis), Flash (content), Maven (LinkedIn)
- **14,000+ contacts** synced from all inbound channels
- **5 email sequences** — all CTAs drive to "Get Pre-Approved in 3 Minutes" (Inspire Phase 1)
- LinkedIn automation (40-50 connections/day, DM sequences)
- CRM sync to GHL and HubSpot
- Ambassador referral management
- Telegram daily pipeline summaries to Todd

### INSPIRE — Loan Origination System (Building, VPS 2)

Originates and closes loans. This is the system Evan will be helping build.

**What's live today** (Phases 1-2 partially, plus operations dashboard):
- 3-tier borrower application flow (Quick App → Pre-Qual → Full App)
- Auto-scoring engine (0-100, auto-decision)
- Magic link borrower authentication
- Operations dashboard with analytics, pipeline funnel, charts
- Hostname-based multi-tenant architecture (borrow/inspire/partner subdomains)
- Admin auth, user management, application review tools

**What the PRDs describe** (10 phases total — 280+ pages of specs written):

| Phase | Name | What It Does | Status |
|-------|------|-------------|--------|
| 1-2 | Intake + Full Application | Quick App pre-qual, multi-step Full App by product type | Partially built (Quick App + Pre-Qual live, Full App form built but not yet integrated with Phase 3+) |
| 3 | Deal Sizing | Auto-size loans via Eastview/ArchWest investor sizers, calculate max LTV/proceeds | PRD complete, not built |
| 4 | Quoting | Generate 1-5 quote options, e-sign term sheets (Dropbox Sign), collect deposits (Stripe) | PRD complete, not built |
| 5 | Third-Party Reports | Auto-order credit reports (CRS), appraisals/title/flood (Single Source), insurance | PRD complete, not built |
| 6 | Diligence | AI document classification + auto-filing, diligence tracking, checklist management | PRD complete, not built |
| 7 | AI Analysis + Credit Memo | Real-time doc analysis (red/yellow/green flags), auto-generate 6-page credit memo, Sage AI underwriting | PRD complete, not built |
| 8 | Pipeline + Closing | 8-stage Kanban (Prospect → Funded), SLA tracking, closing checklists | PRD complete, not built |
| 9 | Tasks & Activity | Task management (create, assign, track), real-time activity feed | PRD complete, not built |
| 10 | Inbox | Central triage of unassigned messages, AI-powered summaries | PRD complete, not built |

---

## The Revenue Pipeline

```
APEX finds leads → ATLAS emails/LinkedIn → Borrower clicks "Get Pre-Approved"
                                                    ↓
                                          INSPIRE Phase 1 (Quick App)
                                                    ↓
                                          Auto-score → Tier 1 / 2 / 3
                                                    ↓
                                     Tier 1: Pre-Qual → Full App → Deal Sizing
                                                    ↓
                                     Quote → Term Sheet → Deposit → Reports
                                                    ↓
                                     AI Underwriting → Credit Memo → Pipeline
                                                    ↓
                                              FUNDED → Revenue
```

**Target volume (90-day sprint):**
- Conservative: 20 loans/month, $80K/month revenue
- Base: 38 loans/month, $150K/month revenue
- Aggressive: 63 loans/month, $250K/month revenue

**Unit economics:**
- Average loan size: $400K
- Revenue per loan: $9,844 (Fix & Flip) to $13,844 (DSCR)
- Target cost per funded loan: <$3,000

---

## What Evan Needs to Know

### The Codebase (Inspire)

See [HANDOFF.md](HANDOFF.md) for the full technical breakdown. Key points:

- **Next.js 16** App Router, TypeScript, Tailwind CSS v4, shadcn/ui
- **Supabase PostgreSQL** via Drizzle ORM (8 tables)
- **One codebase, multiple subdomains** — middleware routes by hostname
- **VPS deployment** — PM2 + Nginx + Cloudflare Tunnel
- **Vercel CI/CD** — auto-deploys on push to main
- **GitHub repo** — github.com/USDVCapital/Inspire

### The PRDs

All PRDs live in `/var/www/inspire/inspire-agentic-los/`. Each is 100-300 pages with detailed specs:

| File | Covers |
|------|--------|
| `inspire-phase-1-2-prd.md` | Intake + Full Application (970 lines) |
| `inspire-phase-3-4-prd.md` | Deal Sizing + Quoting (1,200 lines) |
| `inspire-phase-5-6-prd.md` | Reports + Diligence |
| `inspire-phase-7-prd.md` | AI Analysis + Credit Memo |
| `inspire-phase-8-prd.md` | Pipeline + Closing |
| `inspire-phase-9-prd.md` | Tasks & Activity |
| `inspire-phase-10-prd.md` | Inbox |

### The Strategy Docs

All strategy docs live in `/var/www/inspire/strategy/`:

| File | What It Covers |
|------|---------------|
| `01_Executive_Strategy_Memo.md` | Vision, revenue model, 90-day sprint thesis |
| `02_90_Day_Operating_Plan.md` | Week-by-week execution plan, channel strategy, KPIs |
| `03_Technical_Implementation_Spec.md` | System architecture, integration points, agent specs |
| `04_Unified_Ecosystem_Map.md` | How Apex + Atlas + Inspire + all portals connect |
| `05_Complete_Systems_Architecture_Plan.md` | Full technical architecture across all systems |

### The Agents (OpenClaw)

Inspire will eventually run **4 AI agents** on VPS 2 via OpenClaw:

1. **Orchestrator** — Routes work, manages pipeline state
2. **AI Underwriter (Sage)** — Analyzes documents, generates credit memos, flags exceptions
3. **Comms** — Sends borrower notifications, follow-ups, status updates
4. **Reports** — Orders third-party reports, tracks delivery, auto-files

The `/agents` page in operations shows OpenClaw gateway health. The gateway runs at `localhost:18789`.

---

## What's Built vs. What's Left

### Built and Live Today

| Feature | Where |
|---------|-------|
| Borrower landing page | borrow.usdvcapital.com |
| Quick Application (Tier 1) with auto-scoring | borrow.usdvcapital.com/apply |
| Pre-Qualification (Tier 2) with scoring engine | borrow.usdvcapital.com/prequal |
| Full Application (Tier 3) form | borrow.usdvcapital.com/application |
| Borrower portal with magic link auth | borrow.usdvcapital.com/my-applications |
| Schedule Call (Roam.com embed) | borrow.usdvcapital.com/schedule-call |
| Operations dashboard with KPIs | inspire.usdvcapital.com/dashboard |
| Loans analytics (pipeline, charts) | inspire.usdvcapital.com/loans |
| Application management (3 tabs + detail panel) | inspire.usdvcapital.com/loans |
| Admin auth + user management | inspire.usdvcapital.com/login, /settings |
| Agent health monitoring | inspire.usdvcapital.com/agents |
| Confirmation emails (borrower + team) | Automatic on submission |
| Cross-tier application linking | Quick App ↔ Pre-Qual ↔ Full App |
| Multi-subdomain routing | Middleware-based |
| 9-theme system | Operations pages |

### Next to Build (Priority Order)

| Priority | Feature | PRD Reference | Complexity |
|----------|---------|--------------|------------|
| **High** | Deal Sizing engine (auto-calculate max loan, LTV, proceeds) | Phase 3 | Large — needs Eastview/ArchWest sizer logic |
| **High** | Quote generation (1-5 options, rate sheets) | Phase 4 | Medium — UI + pricing engine |
| **High** | Term sheet e-signature (Dropbox Sign integration) | Phase 4 | Medium — API integration |
| **High** | Deposit collection (Stripe integration) | Phase 4 | Small — Stripe Checkout |
| **High** | 8-stage pipeline Kanban | Phase 8 | Large — drag/drop, SLA tracking |
| **Medium** | Third-party report ordering (CRS, Single Source) | Phase 5 | Medium — API integrations |
| **Medium** | Document management + AI classification | Phase 6 | Large — file upload + AI |
| **Medium** | AI credit memo generation (Sage agent) | Phase 7 | Large — agent + template engine |
| **Medium** | Task management system | Phase 9 | Medium — CRUD + assignments |
| **Medium** | Partner portal (ambassador management) | No PRD yet | Medium |
| **Lower** | Inbox / message triage | Phase 10 | Medium |
| **Lower** | File upload for Full Application docs | Phase 6 related | Small — Supabase Storage |
| **Lower** | SSN/EIN encryption wiring in all API routes | Security | Small |
| **Lower** | Replace default admin credentials | Security | Trivial |
| **Lower** | Investor page in Inspire (currently on Replit) | No PRD yet | Medium |

### Integration Work Needed

| Integration | From → To | Purpose |
|------------|-----------|---------|
| Atlas → Inspire webhook | When borrower clicks CTA | Auto-create deal in Inspire |
| Inspire → Apex webhook | When loan funds | Update lead status to "funded" |
| Inspire → Partner Portal | When referral loan funds | Trigger commission tracking |
| Apex ↔ Atlas bridge | Bidirectional lead sync | Ensure no lead falls through cracks |
| Stripe | Phase 4 deposits | Collect good-faith deposits |
| Dropbox Sign | Phase 4 term sheets | E-signature on term sheets |
| CRS API | Phase 5 credit reports | Auto-pull credit |
| Single Source | Phase 5 appraisals/title/flood | Auto-order reports |

---

## The Capacity Problem Inspire Solves

**Without Inspire:** Todd and Evan handle everything manually.
- Max 15 qualified calls/week each = 120 calls/month
- At 12% close rate = 14 funded loans/month max
- Revenue ceiling: ~$140K/month

**With Inspire:** AI handles qualification, sizing, and underwriting.
- Phase 1 pre-qual filters out 70-80% of unqualified leads automatically
- Phase 3 deal sizing replaces manual Excel calculations
- Phase 7 AI underwriting (Sage agent) replaces a $100K/year junior underwriter
- Todd and Evan only touch Tier 1 deals (3-4 hours/week of calls)
- Capacity: 25-50+ funded loans/month

---

## Existing USDV Capital Apps (Context)

These apps exist outside of Inspire but feed into the ecosystem:

| App | Domain | What It Does | Relevance to Inspire |
|-----|--------|-------------|---------------------|
| USDV Hub | usdvcapital.com | Marketing site, lead capture | Top of funnel → drives to borrow.usdvcapital.com |
| Investor Portal | invest.usdvcapital.com | Full investor lifecycle (KYC, subscriptions, distributions) | Separate system, managed on Replit for now |
| Markets Hub | markets.usdvcapital.com | 20,000+ SEO pages for location keywords | Organic traffic → drives to pre-approval form |
| CRB Website | crb.toddbillings.com | Capital Raising Blueprint courses + coaching | Cross-sell to funded borrowers with 3+ deals |
| Apex | Internal (VPS 1) | 35K leads, scoring, entity mapping | Feeds leads to Atlas → Inspire |
| Atlas | Internal (VPS 1) | 5 AI agents, email sequences, LinkedIn | Engages leads, drives to Inspire |

---

## 90-Day Sprint Timeline

| Week | Revenue Engine (Atlas) | Loan Processing (Inspire) |
|------|----------------------|--------------------------|
| 1-2 | Apex ↔ Atlas bridge, Sequences A+B live, LinkedIn start | Phase 1 Quick App (done), Phase 2 Full App (done) |
| 3-4 | Email to 1K leads, markets.usdv launch, Retell AI | Phase 3 Deal Sizing, Phase 4 Quotes |
| 5-6 | Webinar A, content engine, ambassador onboarding | Phase 4 Term Sheets + Deposits, Phase 5-6 Reports |
| 7-8 | Scale LinkedIn, SMS, metrics review | Phase 7 AI Analysis + Credit Memos |
| 9-10 | Google Ads launch, DataTree mailers | Phase 8 Pipeline Kanban, Phase 9 Tasks |
| 11-12 | Scale proven channels, 20+ ambassadors | Phase 10 Inbox, polish, team training |

**Day 30 Gate:** ≥10 pre-approval apps, ≥5 booked qualified calls
**Day 60 Gate:** ≥3 funded loans, Inspire Phase 1-4 live
**Day 90 Gate:** ≥10 funded loans/month, ≥$100K revenue, all 10 phases operational

---

## Key Decisions Already Made

| Decision | Resolution | Why |
|----------|-----------|-----|
| Custom auth vs NextAuth | Custom auth | Works, no OAuth needs, simpler |
| Separate apps vs unified | Unified (hostname middleware) | One deploy, one DB, one codebase |
| Replit migration timing | Keep Replit live as fallback | Inspire replaces incrementally |
| Admin password hashing | bcrypt (was SHA-256) | Security upgrade |
| Database | Supabase PostgreSQL + Drizzle ORM | Managed, scalable, good DX |
| Hosting | VPS + Cloudflare Tunnel | Full control, $9/month |
| CI/CD | Vercel auto-deploy on push | Preview URLs for PRs |
| Route naming | `/loans` not `/borrowers` | Matches business terminology |
| Investors tab | Hidden from Inspire sidebar | Managed on Replit for now |

---

## Bottom Line

**What exists:** A complete borrower acquisition and intake pipeline (Apex → Atlas → Inspire Phase 1-2) with an operations dashboard for the internal team. The foundation is solid — auth, database, middleware, scoring, email, theming all work.

**What's next:** Phases 3-10 of the LOS turn Inspire from an intake tool into a full loan origination system that can size deals, generate quotes, order reports, underwrite with AI, and manage a pipeline to close. The PRDs are written. The architecture is designed. It needs to be built.

**The bet:** Can we prove that Apex + Atlas + Inspire generates ≥10 funded loans/month at <$3K cost per loan within 90 days? If yes, we have a scalable lending operation. If yes at 25+ loans/month, we have a category-defining fintech.
