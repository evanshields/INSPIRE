# USDV Capital: Complete Systems Architecture Plan (Revised)

## Context — What Already Exists

Todd has already built **8 production applications** across two platforms (Replit + Hostinger VPS). The previous version of this plan assumed we were building portals from scratch — that was wrong. Here's the real inventory:

### Replit Apps (6 USDV + 2 Products)

| # | App | Domain | What It Does | DB | Status |
|---|-----|--------|-------------|-----|--------|
| 1 | **USDV Capital Hub** | usdvcapital.com | Marketing hub, lead capture (investor/borrower/partner), blog, SEO | Neon PG (MemStorage active) | ✅ Live |
| 2 | **Borrower Portal** | borrow.usdvcapital.com | **7-step pre-approval wizard**, auto-scoring (0-100), admin dashboard, email notifications (Resend), activity logging, UTM tracking | PostgreSQL (Replit) | ✅ Live |
| 3 | **Investor Portal** | invest.usdvcapital.com | **Full investor lifecycle** — 7-tier checkout, KYC/accreditation checklists, subscription agreements, Mercury Bank invoicing, monthly distributions, DRIP, banking info (AES-256 encrypted), W-9 collection, 22 DB tables, 5 admin roles | PostgreSQL (Replit) | ✅ Live |
| 4 | **Partner Portal** | partner.usdvcapital.com | Ambassador recruitment funnel, 5-step Typeform application, admin dashboard, email to andre@ + todd@, JWT auth | PostgreSQL (Replit) | ✅ Live |
| 5 | **Markets Hub** | markets.usdvcapital.com | SEO engine — location pages (state→county→city→neighborhood), StoryBrand, calculators, blog, lead magnet, 47+ components | Neon PG (MemStorage active) | ✅ Live |
| 6 | **CRB Website** | crb.toddbillings.com | Capital Raising Blueprint — 7 products ($49-$25K), Stripe payments, GHL CRM pipeline, assessment quiz, blog | Neon PG | ✅ Live |
| 7 | **InvestOS** | (white-label SaaS) | Multi-tenant investment platform for OTHER fund managers. $499/mo pricing. Multi-org, multi-offering. | PostgreSQL | ✅ Built |
| 8 | **RealEstateCFO.ai** | realestatecfo.ai | NEXUS — portfolio management for borrowers. Properties, analytics (IRR, VaR, Sharpe), documents (GCS), loan applications, admin/lender portals. | Neon PG | ✅ Built |

### Hostinger VPS Apps (Existing)

| # | App | Domain | What It Does | Status |
|---|-----|--------|-------------|--------|
| 9 | **Atlas** | atlas.toddbillions.com | AI agent orchestration (5 agents), 14K contacts, 11 email accounts, CRM sync, Telegram, ChatGPT Pro. Todd's personal command center. | ✅ Live |
| 10 | **Apex** | (internal) | Prospecting/lead intelligence. 35K+ leads, ICP scoring, DataTree imports (347K mortgages), entity mapping. | ✅ Live |

### Planned (Not Yet Built)

| # | App | Domain | What It Does |
|---|-----|--------|-------------|
| 11 | **Inspire** | inspire.usdvcapital.com | 10-phase agentic LOS. Full loan lifecycle from intake to closing. AI underwriting. 7 PRDs written (280+ pages). |

---

## The Critical Realization

### What We DON'T Need to Build

The old plan proposed building portals from scratch. But:

| Old Plan Said | Reality |
|---------------|---------|
| "Build investor portal at invest.usdvcapital.com (Month 4+)" | **Already exists.** 22 DB tables, full checkout, KYC, distributions, DRIP, Mercury Bank. |
| "Build partner portal at partner.usdvcapital.com" | **Already exists.** Lead capture, admin dashboard, email notifications. |
| "Build pre-approval form for Get Pre-Approved in 3 Minutes" | **Already exists** at borrow.usdvcapital.com — 7-step wizard with auto-scoring. |
| "Build markets.usdvcapital.com SEO engine" | **Already exists.** Location pages, StoryBrand, calculators, lead capture. |
| "Use Dropbox Sign for subscription agreements" | invest.usdvcapital.com **already has** electronic signature + subscription agreement generation. |
| "Use VerifyInvestor.com for accreditation" | invest.usdvcapital.com **already has** self-certification + admin checklist verification. |

### What We DO Need to Build/Integrate

| Need | Description | Priority |
|------|-------------|----------|
| **Atlas ↔ Replit app integration** | Atlas needs to pull leads FROM and push actions TO the Replit apps via their REST APIs | 🔴 Critical |
| **Apex expansion** | Team-facing campaign management, ambassador analytics, BD dashboard | 🔴 Critical |
| **Inspire (full LOS)** | The 10-phase system extends FAR beyond borrow.usdvcapital.com's simple pre-approval. Inspire handles underwriting, term sheets, 3rd-party reports, credit memos, pipeline management, tasks, inbox. | 🔴 Critical |
| **Partner Portal upgrade** | Current portal is lead capture only — needs referral tracking, commission reports, marketing materials for existing ambassadors | 🟡 Important |
| **Cross-app data sync** | Leads from all Replit apps need to flow into Apex for unified tracking | 🟡 Important |
| **Replit → VPS migration decision** | Cost/benefit analysis of keeping apps on Replit vs. migrating to VPS | 🟢 Future |

---

## Revised Architecture: 11-App Ecosystem

### Current State (Replit + Hostinger)

```
┌─────────────────────── REPLIT CLOUD (Current — Migrating Out) ─────────────────┐
│                                                                                 │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │ USDV Hub     │  │ Markets Hub  │  │ CRB Website  │  │ InvestOS     │       │
│  │ Borrower     │  │ Investor     │  │ Partner      │  │ RECFO.ai     │       │
│  │ Portal       │  │ Portal       │  │ Portal       │  │ (SaaS prods) │       │
│  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘       │
│     ⬇️ Migrating      ⬇️ Migrating      ⬇️ Migrating      🔵 TBD             │
└─────────────────────────────────────────────────────────────────────────────────┘
```

### Target State (Post-Migration)

```
┌─────────────── VERCEL + SUPABASE (Public-Facing — USDV Owned) ────────────────┐
│                                                                                 │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │ USDV Hub     │  │ Markets Hub  │  │ Partner      │  │ Investor     │       │
│  │ usdvcapital  │  │ markets.usdv │  │ Portal       │  │ Portal       │       │
│  │ .com         │  │ capital.com  │  │ partner.usdv │  │ invest.usdv  │       │
│  │              │  │              │  │ capital.com  │  │ capital.com  │       │
│  │ Vercel SSR   │  │ Vercel SSG   │  │              │  │              │       │
│  │ Supabase     │  │ (SEO boost   │  │ Vercel +     │  │ Vercel +     │       │
│  │              │  │  from edge)  │  │ Supabase     │  │ Supabase     │       │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘       │
│         │                 │                  │                  │               │
│  ┌──────┴─────────────────┴──────────────────┴──────────────────┘               │
│  │     All lead data flows to Atlas via REST API / Supabase webhooks           │
│  └──────┬──────────────────────────────────────────────────────────┘            │
│         │                                                                       │
│  ┌──────▼───────┐  ┌──────────────┐                                            │
│  │ CRB Website  │  │ (Month 4+)   │                                            │
│  │ crb.toddbill │  │              │                                            │
│  │ ings.com     │  │              │                                            │
│  │ Vercel +     │  │              │                                            │
│  │ Supabase     │  │              │                                            │
│  └──────────────┘  └──────────────┘                                            │
│                                                                                 │
└──────────────────────────────┬──────────────────────────────────────────────────┘
                               │ REST APIs + Supabase Realtime
                               │
┌──────────────────────────────┼──────────────────────────────────────────────────┐
│                      VPS 1 (Hostinger — Todd Only)                                │
│                              │                                                   │
│  ┌──────────────────┐  ┌────▼─────────────┐                                    │
│  │      ATLAS       │  │      APEX        │                                    │
│  │  AI Engine        │◄▶│  Growth Platform │                                    │
│  │  (Todd Only)      │  │  (Team-Facing)   │                                    │
│  │                   │  │                  │                                    │
│  │  • 6 AI agents    │  │  • Unified leads │                                    │
│  │  • Email exec     │  │  • Campaign mgmt │                                    │
│  │  • LinkedIn exec  │  │  • Sequence stats│                                    │
│  │  • CRM sync       │  │  • Ambassador    │                                    │
│  │  • 14K contacts   │  │    analytics     │                                    │
│  │  • CRB business   │  │  • BD pipeline   │                                    │
│  │  • Telegram       │  │  • Investor pipe │                                    │
│  │  • Investor       │  │    (Todd-only)   │                                    │
│  │    outreach exec  │  │                  │                                    │
│  └──────────────────┘  └──────────────────┘                                    │
│                              │                                                   │
└──────────────────────────────┼───────────────────────────────────────────────────┘
                               │ Private Network (Hostinger)
┌──────────────────────────────┼───────────────────────────────────────────────────┐
│                      VPS 2 (Hostinger — Team-Facing)                               │
│                              │                                                   │
│                      ┌───────▼──────────┐                                       │
│                      │     INSPIRE      │                                       │
│                      │  Agentic LOS     │                                       │
│                      │  (Team-Facing)   │                                       │
│                      │                  │                                       │
│                      │  • 10-phase LOS  │                                       │
│                      │  • 4 AI agents   │                                       │
│                      │  • AI underwrite │                                       │
│                      │  • Pipeline mgmt │                                       │
│                      │  • Doc analysis  │                                       │
│                      │  • Term sheets   │                                       │
│                      │  • Credit memos  │                                       │
│                      │  • Task mgmt     │                                       │
│                      │  • Deal inbox    │                                       │
│                      │                  │                                       │
│                      │  Absorbs borrow. │                                       │
│                      │  usdvcapital.com │                                       │
│                      │  pre-approval    │                                       │
│                      │  into Phase 1    │                                       │
│                      └──────────────────┘                                       │
│                                                                                  │
└──────────────────────────────────────────────────────────────────────────────────┘
```

---

## How Inspire Relates to borrow.usdvcapital.com

This is a critical architectural decision:

| Feature | borrow.usdvcapital.com (Replit) | Inspire (VPS 2) |
|---------|-------------------------------|-----------------|
| Pre-qualification / intake | ✅ 7-step wizard, auto-scoring | Phase 1: Quick App (same concept, enhanced) |
| Full loan application | ❌ Not built | Phase 2: Full app with guarantor, entity, experience |
| Deal sizing / structuring | ❌ Not built | Phase 3: Automated deal structuring |
| Term sheet generation | ❌ Not built | Phase 4: AI-generated term sheets + e-sign |
| 3rd-party reports | ❌ Not built | Phase 5: Single Source, CRS APIs |
| AI underwriting | ❌ Not built (basic scoring only) | Phase 6-7: Full AI document classification + credit memos |
| Pipeline management | ❌ Not built | Phase 8: Visual pipeline with deal stages |
| Task management | ❌ Not built | Phase 9: Per-deal task tracking + assignments |
| Inbox / communications | ❌ Not built | Phase 10: Unified deal communications |

**Decision options:**

| Option | Approach | Pros | Cons |
|--------|----------|------|------|
| **A: Inspire replaces Borrower Portal** | Migrate borrow.usdvcapital.com functionality into Inspire. Inspire Phase 1 becomes the public pre-qual form. Old Replit app retired. | Single system, no sync needed, full lifecycle in one place | Loses existing working app; migration effort |
| **B: Inspire extends Borrower Portal** | Keep borrow.usdvcapital.com as public intake. Inspire starts at Phase 2 when admin accepts an application. Webhook syncs data. | Keeps working app, incremental approach | Two systems for one workflow, sync complexity |
| **C: Hybrid — Inspire is internal only** | borrow.usdvcapital.com stays as public-facing intake. Inspire is the internal LOS that team uses once a deal enters the pipeline. Webhook pushes app data to Inspire on submission. | Clean separation: public intake vs. internal processing | Still need webhook integration, potential data duplication |

**Recommendation: Option C (Hybrid)** — Keep the Replit borrower portal as the public-facing intake form (it's already working, has email notifications, UTM tracking). Inspire becomes the powerful internal system where the team manages deals from submission through closing. A webhook fires on borrow.usdvcapital.com submission → creates a deal in Inspire Phase 1.

---

## Replit Apps: Keep, Migrate, or Retire?

| App | Decision | Trigger to Migrate |
|-----|---------|-------------------|
| **usdvcapital.com** (Hub) | ✅ Keep on Replit | No trigger — working fine, low maintenance |
| **borrow.usdvcapital.com** | 🔄 Absorb into Inspire | When Inspire Phase 1 is built (Week 2-4). Inspire replaces it. |
| **invest.usdvcapital.com** | ✅ Keep on Replit | No trigger — 22 tables, Mercury Bank, AES encryption all working. Don't touch. |
| **partner.usdvcapital.com** | 🔄 Upgrade (Replit or migrate) | When ambassador program launches (Week 5-6). Decide then: upgrade in Replit or rebuild on Vercel/Supabase. |
| **markets.usdvcapital.com** | ✅ Keep on Replit | No trigger — SEO engine working. Atlas syndicates content to its blog API. |
| **CRB website** | ✅ Keep on Replit | No trigger — CRB deferred to Month 4+ anyway |
| **InvestOS** | ✅ Keep on Replit | Separate SaaS product. Not part of USDV operations. |
| **RealEstateCFO.ai** | ✅ Keep on Replit | Separate SaaS product. Not part of USDV operations. |

### Migration Strategy: Replit → Self-Managed Infrastructure

**Strategic decision: Migrate GRADUALLY, not all at once.** Replit apps are working. They have SSL, auth, databases, mobile views. Migration is an infrastructure project that generates zero revenue. The 90-day sprint is about closing loans — not moving servers.

**Rule: Migrate apps only when there's a NATURAL trigger:**
- Borrower Portal → migrates when Inspire Phase 1 absorbs it (already planned)
- Partner Portal → migrates when it needs the big upgrade (auth, referral tracking, commissions)
- Other apps → migrate when they need major changes OR when Replit costs become unbearable
- InvestOS + RECFO → separate product decisions, not part of USDV operations

**Development approach going forward:** All NEW systems (Inspire, Apex expansion, Atlas features) built via Claude Code. No new Replit apps. Existing Replit apps maintained via Claude Code + GitHub (clone repos, develop locally, push updates).

**Replit actual cost (from invoices):**

| Period | Replit Spend |
|--------|-------------|
| Nov 2025 | $970.65 |
| Dec 2025 | $1,727.90 |
| Jan 2026 | $1,450.62 |
| Feb 2026 | $332.69 |
| Mar 2026 | $379.75 |
| **5-Month Total** | **$4,861.61** (~$972/mo average) |

**Claude Max actual cost:** $125/mo × 5 months = **$625** — built Atlas + Apex (more sophisticated than any Replit app).

**Replit cost 7.8× more than Claude Code for LESS capable systems.**

Replit's cost comes from two sources:
1. Deployment hosting fees (compute per app)
2. **Marked-up LLM API calls** — every time you vibe code a change, Replit charges you for AI usage at a markup over raw API costs

**Target stack (self-managed):**
| Layer | Technology | Cost |
|-------|-----------|------|
| Frontend hosting | **Vercel** (Next.js/React) | Free tier (hobby) or $20/mo (Pro) |
| Database | **Supabase** (PostgreSQL + auth + storage) | Free tier or $25/mo (Pro) per project |
| Compute (AI agents) | **Hostinger VPS** | ~$7-10/mo per VPS |
| DNS/CDN | **Cloudflare** (already using) | Free |
| Email | **Resend** (already using across all apps) | Current plan |
| Payments | **Stripe** (CRB) / **Mercury Bank** (Investor Portal) | Already configured |
| Code development | **Claude Code** (CLI/VS Code) | $125/mo Claude Max |
| Source control | **GitHub** (USDV org) | Free |

**Estimated monthly cost after migration:**
| Item | Cost |
|------|------|
| Vercel (1 Pro account, all apps) | $20/mo |
| Supabase (2-3 Pro projects) | $50-75/mo |
| Hostinger VPS 1 (Atlas + Apex) | ~$9/mo (existing) |
| Hostinger VPS 2 (Inspire) | ~$9/mo (new) |
| Claude Max | $125/mo |
| ChatGPT Pro (agent fleet) | $200/mo |
| Resend, Stripe, etc. | Already paid |
| **Total** | **~$413-438/mo** |

**vs. Replit: ~$972/mo average** (and that's JUST hosting — doesn't include Claude Max which you'd pay either way).

**Annual savings: ~$6,400-6,700/yr** by migrating off Replit.

**What you get for LESS money:**
- Full infrastructure control (no vendor lock-in)
- GitHub version control (proper CI/CD, code review)
- Edge rendering on Vercel (faster page loads = better SEO)
- Supabase auth, realtime, storage, Row Level Security
- VPS compute for AI agents ($0 marginal via ChatGPT Pro)
- Claude Code for all development across ALL apps
- No marked-up LLM API calls

### Migration Priority (Not All At Once)

| Priority | App | Migrate To | Complexity | When |
|----------|-----|-----------|------------|------|
| 1️⃣ | **Borrower Portal** (borrow.usdvcapital.com) | Absorb into Inspire (VPS 2) or Vercel + Supabase | Medium (has scoring engine, admin, emails) | Week 2-4 (as Inspire Phase 1 is built) |
| 2️⃣ | **Partner Portal** (partner.usdvcapital.com) | Vercel + Supabase | Low (simple CRUD, JWT auth) | Week 5-6 (during upgrade) |
| 3️⃣ | **Markets Hub** (markets.usdvcapital.com) | Vercel (perfect for SSR/SSG, SEO boost from edge rendering) | Medium (47+ components, location data) | Month 2 |
| 4️⃣ | **Investor Portal** (invest.usdvcapital.com) | Vercel + Supabase | High (22 tables, Mercury Bank, AES encryption, DRIP) | Month 3-4 |
| 5️⃣ | **USDV Hub** (usdvcapital.com) | Vercel + Supabase | Low (marketing site, lead forms) | Month 2 |
| 6️⃣ | **CRB Website** (crb.toddbillings.com) | Vercel + Supabase | Medium (Stripe, GHL CRM, blog) | Month 4+ (CRB deferred anyway) |
| 🔵 | **InvestOS** (SaaS product) | Keep on Replit OR migrate later | High (multi-tenant) | TBD (separate product decision) |
| 🔵 | **RealEstateCFO.ai** (SaaS product) | Keep on Replit OR migrate later | High (GCS, analytics engine) | TBD (separate product decision) |

### Migration Approach Per App

**For each app migration:**
1. Create Supabase project (USDV-owned) → run Drizzle schema migrations
2. Clone Replit repo to GitHub (USDV org)
3. Refactor: swap Neon/Replit PG for Supabase client, swap Replit Auth for Supabase Auth
4. Deploy frontend to Vercel (connect GitHub repo, set env vars)
5. If app has backend compute needs (cron jobs, heavy processing): add API routes or use Vercel serverless functions
6. Point Cloudflare DNS from Replit to Vercel
7. Test thoroughly, then decommission Replit deployment
8. Total migration per simple app: ~1-2 days. Complex app: ~3-5 days.

---

## Integration Architecture: Atlas ↔ Replit Apps

Atlas becomes the **central nervous system** that connects all Replit apps to the VPS-based systems:

```
┌─────────────────────────────────────────────────────────────┐
│                     ATLAS (VPS 1)                            │
│              Central Intelligence Hub                        │
│                                                              │
│  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐       │
│  │  PULL   │  │  PULL   │  │  PULL   │  │  PULL   │       │
│  │  leads  │  │  apps   │  │  leads  │  │  orders │       │
│  │  from   │  │  from   │  │  from   │  │  from   │       │
│  │  Hub    │  │  Borrow │  │  Partner│  │  Invest │       │
│  └────┬────┘  └────┬────┘  └────┬────┘  └────┬────┘       │
│       │            │            │            │              │
│       ▼            ▼            ▼            ▼              │
│  ┌──────────────────────────────────────────────────┐      │
│  │           UNIFIED LEAD / CONTACT STORE           │      │
│  │         (SQLite contacts.db — 14K+ contacts)      │      │
│  │                                                    │      │
│  │  Tags: source=borrow, source=invest,              │      │
│  │        source=partner, source=markets,             │      │
│  │        source=crb, source=hub                      │      │
│  └──────────────────────────────────────────────────┘      │
│       │                                                      │
│       ▼                                                      │
│  ┌──────────────────────────────────────────────────┐      │
│  │              SEQUENCE ENGINE                      │      │
│  │  • Seq A: Good Leverage (borrowers)               │      │
│  │  • Seq B: Builder's Partner (construction)        │      │
│  │  • Seq D: Private Investor Briefing (Month 4+)   │      │
│  │  • Seq E: Ambassador Program                      │      │
│  └──────────────────────────────────────────────────┘      │
│       │                                                      │
│       ▼                                                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  GHL Sync    │  │  HubSpot     │  │  Apex Sync   │      │
│  │  (CRM)       │  │  Sync        │  │  (dashboard) │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

### Specific API Integrations Needed

| Replit App | Atlas Pulls (GET) | Atlas Pushes (POST/PATCH) |
|------------|-------------------|--------------------------|
| **borrow.usdvcapital.com** | `GET /api/leads/borrower`, `GET /api/preapproval` (all apps) | Could `PATCH /api/admin/preapproval/:id` to update status |
| **invest.usdvcapital.com** | `GET /api/admin/orders` (all investor orders), `GET /api/admin/stats` | `POST /api/admin/orders/:id/send-distribution-statement` |
| **partner.usdvcapital.com** | `GET /api/admin/leads` (all partner leads) | `PATCH /api/admin/leads/:id/status` (approve/reject) |
| **markets.usdvcapital.com** | `GET /api/term-sheet-requests` (leads from quote forms) | `POST /api/blog` (Atlas syndicates content) |
| **usdvcapital.com** | `GET /api/leads/investor`, `GET /api/leads/borrower`, `GET /api/leads/ambassador` | — |
| **CRB** | `GET /api/admin/assessments`, `GET /api/admin/applications` | `POST /api/blog/posts` (Atlas publishes CRB content) |

**Auth needed per app:**
- borrow.usdvcapital.com: Admin session cookie (email/password)
- invest.usdvcapital.com: Admin session cookie
- partner.usdvcapital.com: JWT Bearer token
- markets.usdvcapital.com: No auth on reads (⚠️ gap — should add API key)
- usdvcapital.com: No auth on reads (⚠️ gap — should add API key)
- CRB: `X-API-Key` header for blog, `ADMIN_PASSWORD` for admin

---

## System Roles (Revised — All 11 Apps)

| System | What It Does | Who Uses It | Where |
|--------|-------------|-------------|-------|
| **Atlas** | AI engine. Executes email sequences, LinkedIn automation, CRM sync. Pulls leads from ALL Replit apps. Todd's personal command center + CRB. | Todd only | VPS 1 |
| **Apex** | Team-facing Growth Platform. Aggregates leads from all sources. Campaign management, sequence metrics, ambassador analytics, BD pipeline, investor pipeline (Todd-only). | Todd + team | VPS 1 |
| **Inspire** | 10-phase agentic LOS. Internal loan processing from submission → closing. AI underwriting, term sheets, credit memos, pipeline, tasks, inbox. | Todd, Evan, Anthony, Chuck, future LOs | VPS 2 (new) |
| **Borrower Portal** | Public-facing borrower intake. Pre-approval wizard + auto-scoring. Entry point → Inspire. | Borrowers (public) | Replit |
| **Investor Portal** | Full investor lifecycle. Checkout, KYC, distributions, DRIP, banking. | Investors (public), Todd (admin) | Replit |
| **Partner Portal** | Ambassador recruitment + (needs upgrade) referral tracking, commissions. | Ambassadors (public), Andre (admin) | Replit |
| **Markets Hub** | SEO engine. Location-specific landing pages → funnels to borrow.usdvcapital.com. | Public (organic search) | Replit |
| **USDV Hub** | Main website. Routes visitors to correct portal. | Public | Replit |
| **CRB Website** | Capital Raising Blueprint business. Products, payments, content. | CRB customers | Replit |
| **InvestOS** | White-label SaaS product. Separate revenue stream. | External fund managers | Replit |
| **RealEstateCFO.ai** | Portfolio management SaaS/service. | RE investors (clients) | Replit |

---

## Investor Acquisition — ALREADY SOLVED

The old plan treated investor acquisition as a future build. **invest.usdvcapital.com already handles:**

✅ 7-tier investment checkout ($1K → $1M)
✅ Two share classes (Preferred Income 12%, Preferred Growth 3-10x)
✅ KYC and accreditation checklists (admin-managed)
✅ Subscription agreement generation + countersigning
✅ Mercury Bank invoicing (ACH payment collection)
✅ Monthly distribution calculations (prorated first month)
✅ DRIP (Dividend Reinvestment Plan) with ledger
✅ Banking info collection (AES-256 encrypted, secure token links)
✅ W-9 collection and viewing
✅ 5 admin roles (super_admin, fund_admin, investor_relations, distributions, read_only)
✅ Prospect education funnel with readiness scoring and badges
✅ Statement records with draft → sent → confirmed workflow

**What Atlas adds:**
- Sequence D email outreach to find accredited investors
- Scout researches potential investors
- Investor pipeline tracking in Apex (Todd-only tab)
- Automated content syndication to markets blog for investor SEO

**What still needs to happen (Month 4+):**
- Connect Atlas's Sequence D → invest.usdvcapital.com CTAs
- Atlas pulls investor order data for pipeline tracking
- Atlas sends quarterly update emails on behalf of the fund

---

## Ambassador Program — Partially Built, Needs Upgrade

**partner.usdvcapital.com currently has:**
✅ 5-step recruitment form (lead capture)
✅ Admin dashboard (approve/reject/upgrade)
✅ Email notifications to andre@ + todd@
✅ UTM + referral code tracking
✅ Pro tier code exists (hidden in UI)

**What's MISSING for the full ambassador program:**
❌ Ambassador login/dashboard (they can't log in to see their referrals)
❌ Referral submission form (ambassadors can't submit referrals through portal)
❌ Commission tracking (no data model for commissions)
❌ Marketing materials / resource library
❌ Briefing replays / event scheduling
❌ Referral→Loan pipeline connection (no webhook to Inspire)

**Upgrade plan:**
1. Add ambassador auth (Replit Auth or password-based login)
2. Add referral submission form + tracking table
3. Add commission calculation (triggered by Inspire loan funded event)
4. Add marketing materials download section
5. Add briefing replay / event section
6. Connect to Inspire via webhook (referral submitted → deal created)

---

## 24/7 Agentic Workforce Architecture

### How Agents Run (Infrastructure)

| Component | VPS 1 (Atlas) | VPS 2 (Inspire) | Development |
|-----------|--------------|-----------------|-------------|
| **Gateway** | OpenClaw (Telegram, sessions, tools) | OpenClaw (Telegram, WhatsApp, sessions, tools) | N/A |
| **AI Proxy** | `chatgpt-codex-proxy.js` on port 8081 | `chatgpt-codex-proxy.js` on port 8081 | N/A |
| **Messaging** | Telegram (Todd's bot) | Telegram (team bot) + WhatsApp (borrower comms) | N/A |
| **Agent Trigger** | Cron (60s tick) + Telegram + webhooks | Cron + Telegram + webhooks + WhatsApp | Human-initiated |
| **Max Concurrent** | 2 codex processes | 2 codex processes | Unlimited (Claude Max) |
| **Models** | GPT-5.2, GPT-5.3-codex, GPT-5.3-codex-spark | Same (shared ChatGPT Pro tokens) | Claude Opus/Sonnet |
| **Cost** | $0 marginal (ChatGPT Pro $200/mo shared) | $0 marginal (same tokens) | $125/mo Claude Max |
| **Runs 24/7?** | ✅ Yes (pm2 managed) | ✅ Yes (pm2 managed) | ❌ No (session-based) |

**Key insight: Agents are NOT "always thinking."** They're event-driven and cron-driven. They wake up when triggered, do their job, and sleep. The proxy runs 24/7 via pm2, but agents only consume CPU when active.

**ChatGPT Pro token sharing:** Both VPSes use the same tokens from `/data/.codex/auth.json`. Tokens expire ~10 days — must `codex login --device-auth` on BOTH VPSes when refreshing. Total concurrent: 4 agent tasks (2 per VPS). At ~20% CPU per codex process, peak load = 80%.

### OpenClaw on BOTH VPSes

Both VPSes run their own OpenClaw instance — same proven framework, adapted for different workflows:

| Feature | VPS 1 — Atlas OpenClaw | VPS 2 — Inspire OpenClaw |
|---------|----------------------|--------------------------|
| **Telegram bot** | Atlas bot (Todd's personal command center) | Inspire bot (team deal notifications, pipeline queries) |
| **WhatsApp** | Marketing outreach (future) | Borrower communications (doc requests, status updates) |
| **Session management** | 6 agents (Atlas, Kit, Scout, Sage, Flash, Maven) | 4 agents (Orchestrator, AI Underwriter, Comms, Reports) |
| **Tool invocation** | MCP + atlas-tools.json (21 tools) | MCP + inspire-tools.json (deal-specific tools) |
| **Device pairing** | Todd's devices | Team devices (Evan, Anthony, Chuck) |
| **Who talks to it** | Todd only | Todd + team members |
| **Telegram topics** | Personal CRM, marketing, CRB, research | Deal pipeline, underwriting, borrower comms, tasks |

**Setup approach:** Clone the Atlas OpenClaw framework (openclaw.json, chatgpt-codex-proxy.js, MCP server pattern) to VPS 2 and adapt for Inspire's workflows:
- New Telegram bot token (separate bot for Inspire)
- New openclaw.json with Inspire agent definitions and SOUL files
- New MCP server (inspire-mcp-server.js) with deal-specific tools
- New tool definitions (inspire-tools.json) for loan processing actions
- Same codex proxy pattern ($0 via shared ChatGPT Pro tokens)

### Claude Code's Role (Development, NOT Production Agents)

Claude Code ($125/mo Max plan) is Todd's **development tool**:
- Build new features on any system (Atlas, Apex, Inspire, Replit apps)
- Co-work mode for parallel development tasks (e.g., build Inspire Phase 5 while fixing Atlas bug)
- Code review, debugging, architecture planning
- **NOT for 24/7 autonomous agents** — sessions end when CLI closes

Think of it this way:
- **Claude Code** = the architect who designs the house (you directing it)
- **ChatGPT Pro agents** = the workers who run the house 24/7 (autonomous)

### Atlas Agents (VPS 1 — Todd Only, via OpenClaw)

| Agent | Model | Role | Data Access |
|-------|-------|------|-------------|
| **Atlas** | gpt-5.2 | Chief of Staff. Routes tasks, reports, campaign logic. Pulls from all Replit app APIs. | Everything on VPS 1 + Replit APIs |
| **Kit** | gpt-5.3-codex | Infrastructure. Builds scripts, monitors health across all systems. | Server + code + health endpoints |
| **Scout** | gpt-5.2 | Research. Lead enrichment, competitive intel, investor research. + Perplexity web search. | Apex data + web |
| **Sage** | gpt-5.2 | Analysis. Market analysis, ICP classification, investor qualification. | Apex data |
| **Flash** | gpt-5.3-codex-spark | Content. Email copy, social posts, DM content, blog posts for markets + CRB. | Marketing data |
| **Maven** | gpt-5.2 | LinkedIn. Connection automation, DM drips. | LinkedIn/Unipile |

### Inspire Agents (VPS 2 — Team System, via Inspire OpenClaw)

| Agent | Model | Role | Data Access | Trigger |
|-------|-------|------|-------------|---------|
| **TBD** (Orchestrator) | gpt-5.2 | Pipeline commander. Monitors deals, routes tasks, daily deal briefs via Telegram. | All Inspire data | Cron (15 min) + Telegram |
| **TBD** (AI Underwriter) | gpt-5.2 | Document analysis, credit memos, exception flags. Reports findings to Telegram. | Doc data room + lender guidelines | Webhook (doc uploaded) + Telegram |
| **TBD** (Comms) | gpt-5.3-codex-spark | Borrower notifications via email/WhatsApp, doc requests, status updates. | Deal-specific borrower data | Event (stage change) |
| **TBD** (Reports) | gpt-5.2 | Orders/monitors 3rd-party reports (Single Source, CRS). Alerts team on Telegram when reports arrive. | Report APIs + deal data | Event (deal reaches Phase 5) |

**Hard boundary:** Inspire agents CANNOT access Atlas data. Atlas agents CANNOT access Inspire borrower PII/SSN/credit data.

### Concurrency & Cost Summary

| Resource | Amount | Cost |
|----------|--------|------|
| ChatGPT Pro (shared across both VPSes) | Unlimited codex calls | $200/mo |
| Max simultaneous agent tasks | 4 (2 per VPS) | Included |
| Claude Max (development) | Unlimited Claude Code sessions | $125/mo |
| Hostinger VPS 1 (Atlas + Apex) | 1 server | ~$9/mo |
| Hostinger VPS 2 (Inspire) | 1 server | ~$9/mo |
| **Total agentic infrastructure** | **10 agents, 24/7** | **~$343/mo** |

---

## Cross-System Data Flows

```
REPLIT APPS                    VPS 1                        VPS 2
┌──────────┐   REST APIs    ┌──────────┐  Private Net   ┌──────────┐
│ Borrower │──────────────▶│  ATLAS   │◄──────────────▶│ INSPIRE  │
│ Portal   │  leads, apps  │  (pulls) │  deals, status │  (LOS)   │
├──────────┤               │          │                │          │
│ Investor │──────────────▶│          │                │          │
│ Portal   │  orders,stats │          │                │          │
├──────────┤               │    ┌─────▼──┐             │          │
│ Partner  │──────────────▶│    │  APEX  │◄────────────│          │
│ Portal   │  leads        │    │(growth)│  deal status │          │
├──────────┤               │    └────────┘             │          │
│ Markets  │──────────────▶│                           │          │
│ Hub      │  term requests│          │                │          │
├──────────┤               │          │                │          │
│ USDV Hub │──────────────▶│          │                │          │
│          │  all leads    │          │                │          │
├──────────┤               │          │                │          │
│ CRB      │──────────────▶│          │                │          │
│          │ assessments   │          │                │          │
└──────────┘               └──────────┘                └──────────┘
```

### Key Integration Flows

| Flow | From → To | How | Priority |
|------|-----------|-----|----------|
| **Borrower applies** | Borrower Portal → Inspire | Webhook on submission → creates Inspire Phase 1 deal | 🔴 Week 2 |
| **Lead sync** | All Replit apps → Atlas contacts.db | Cron job pulls new leads every 15 min | 🔴 Week 1 |
| **Sequence execution** | Atlas → Borrowers/Investors/Partners | Atlas sends emails via Resend based on Apex campaigns | 🔴 Week 1 |
| **Ambassador referral** | Partner Portal → Inspire | Webhook on referral → creates deal with partner attribution | 🟡 Week 5 |
| **Loan funded** | Inspire → Partner Portal | Webhook on fund → creates commission record | 🟡 Week 6 |
| **Deal status** | Inspire → Apex | Webhook on stage change → updates Apex BD pipeline | 🟡 Week 4 |
| **Investor outreach** | Atlas → Investor Portal | Sequence D emails link to invest.usdvcapital.com CTAs | 🟢 Month 4+ |
| **Content syndication** | Atlas (Flash) → Markets blog, CRB blog | Atlas calls blog POST APIs to publish content | 🟢 Month 2+ |
| **Investor reporting** | Investor Portal → Apex | Atlas pulls order stats for investor pipeline tab | 🟢 Month 4+ |

---

## VPS Architecture

### VPS 1 (Existing — Todd Only): Atlas + Apex
- **Purpose:** AI engine, personal data, marketing automation, team dashboard
- **Who has access:** Todd only (Atlas), Todd + team (Apex)
- **Data:** 14K contacts, marketing data, CRB business, personal emails

### VPS 2 (New — Team-Facing): Inspire
- **Purpose:** Internal loan origination system
- **Who has access:** Todd, Evan, Anthony, Chuck, future LOs (role-based)
- **Data:** Borrower PII, loan documents, credit reports, term sheets

### Replit Cloud (Public-Facing): All Portals
- **Purpose:** Public websites and customer-facing portals
- **Who has access:** Public (with auth for admin/investor/ambassador portals)
- **Data:** Per-app PostgreSQL databases, lead forms, investor orders

### Governance (Critical)
All infrastructure under USDV Capital company accounts:
- VPS billing → USDV Hostinger account
- GitHub repos → USDV org (Evan as collaborator, not owner)
- Domains → USDV Cloudflare account
- Vercel team → USDV account
- Supabase org → USDV account (all projects under one org)
- Stripe/Mercury/API keys → USDV accounts
- Resend → USDV account (already has 4 sending domains)
- Evan's existing VPS/repo → migrate to USDV control
- Replit apps → source code cloned to USDV GitHub, Replit decomissioned after migration

---

## Implementation Sequence (Revenue-First)

**Philosophy: Every week should move closer to closing loans. Infrastructure serves revenue, not the other way around. Replit apps stay running until there's a natural reason to migrate.**

### Phase 1 — Revenue Engine (Weeks 1-2)
**Goal: Atlas starts generating loan applications**

1. Set up Apex → Atlas bridge for email sequence execution
2. Activate email Sequences A + B through Atlas (borrower outreach)
3. Build Atlas → Replit API integration (pull leads from borrow, partner, markets, hub apps)
4. Create cron jobs: pull new leads from Replit apps every 15 min
5. LinkedIn automation (Maven agent) — 50/day cap, connections + DM sequences
6. markets.usdvcapital.com content syndication (Flash agent publishes to blog API)
7. Set up USDV GitHub org + clone all Replit source code as backup

### Phase 2 — Inspire Foundation (Weeks 2-6)
**Goal: Build the loan origination system**

8. Provision USDV-owned VPS 2 (Hostinger, same datacenter as VPS 1)
9. Install Inspire stack on VPS 2 (Node.js, pm2, codex, proxy)
10. Build Inspire Phase 1-2 (intake + full application) — **absorbs borrow.usdvcapital.com** pre-approval
11. Build Inspire Phase 3-4 (deal sizing + term sheets)
12. Webhook: when application submitted on Replit borrower portal → create deal in Inspire (bridge until Inspire Phase 1 replaces it)
13. Activate email Sequence E (ambassador recruitment) through Atlas
14. Migrate Evan's repo/VPS to USDV control

### Phase 3 — Full Pipeline (Weeks 6-10)
**Goal: End-to-end loan processing + ambassador program**

15. Build Inspire Phase 5-7 (3rd-party reports → AI underwriting → credit memos)
16. Build Inspire Phase 8-10 (pipeline dashboard → tasks → inbox)
17. Cross-VPS webhooks (Inspire ↔ Atlas/Apex deal status sync)
18. Upgrade Partner Portal (add auth, referral tracking, commissions) — on Replit or migrated, TBD at that point
19. Partner Portal commission integration (Inspire loan funded → commission webhook)
20. Inspire agent fleet deployment (Orchestrator, AI Underwriter, Comms, Reports)
21. Retell AI for incomplete application follow-up

### Phase 4 — Investor Activation + CRB (Month 4+)
**Goal: Activate deferred business lines**

22. Activate Sequence D (investor outreach) — links to invest.usdvcapital.com (already working on Replit)
23. Add Investor Pipeline tab to Apex (Todd-only)
24. Atlas → Investor Portal API integration (pull order data for pipeline tracking)
25. Begin CRB marketing sequences (Sequence C)
26. Evaluate Replit migration status — migrate remaining apps if/when natural triggers occur

### Ongoing — Replit Migration (As Needed)
These happen ONLY when triggered, not on a fixed schedule:
- **borrow.usdvcapital.com** → retires when Inspire Phase 1 goes live (Week 4-6)
- **partner.usdvcapital.com** → migrates during upgrade if it makes sense (Week 6-8)
- **Everything else** → stays on Replit until a natural trigger (major upgrade needed, Replit cost spike, reliability issue)
- **InvestOS + RealEstateCFO.ai** → separate product decisions, not part of this plan

### Verification Checkpoints
- ✅ Atlas email sequences generating loan applications (open rates, reply rates, app submissions)
- ✅ LinkedIn connections converting to pre-approval applications
- ✅ All Replit app leads flowing into Atlas contacts.db (tagged by source)
- ✅ End-to-end lending: Markets organic → Borrower intake → Inspire pipeline → funded → Partner Portal commission
- ✅ End-to-end investor (Month 4+): Atlas Sequence D → invest.usdvcapital.com checkout → funded → distributions
- ✅ Security: VPS 2 cannot access Atlas data. Each app has isolated database.
- ✅ Role-based: Evan sees deals in Inspire, Andre sees ambassadors in Partner Portal + Apex, Todd sees everything
- ✅ Governance: all new infrastructure under USDV accounts
