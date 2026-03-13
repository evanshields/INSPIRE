# USDV Capital: Unified Agentic Ecosystem Map
## Apex × Atlas × Inspire — One Pipeline, Zero Duplication

**Date:** March 12, 2026
**Version:** 1.0
**Audience:** Internal leadership + engineering

---

## 1. The Big Picture

USDV Capital operates three interconnected systems that form a complete **borrower lifecycle pipeline**:

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                    USDV CAPITAL AGENTIC PIPELINE                            │
│                                                                              │
│  ┌─────────────┐     ┌─────────────┐     ┌──────────────────────────────┐   │
│  │             │     │             │     │                              │   │
│  │    APEX     │────▶│    ATLAS    │────▶│          INSPIRE             │   │
│  │             │     │             │     │                              │   │
│  │  FIND them  │     │ ENGAGE them │     │  FUND them                   │   │
│  │             │     │             │     │                              │   │
│  └─────────────┘     └─────────────┘     └──────────────────────────────┘   │
│                                                                              │
│  35K+ leads          14K contacts         10-phase LOS                      │
│  scored & enriched   AI agent fleet       intake → closing                  │
│  ICP classified      email/LinkedIn       auto-sizing, AI UW               │
│  entity mapped       CRM synced           e-sign, payments                  │
│                                                                              │
└──────────────────────────────────────────────────────────────────────────────┘
```

### What Each System Does (No Overlap)

| System | Purpose | Stage | Status |
|--------|---------|-------|--------|
| **Apex** | Find & score borrowers. Import data (DataTree: 347K mortgages, 134K entities, 35K people). Score leads 0-100. Classify ICP. Map entity relationships. Enrich with email/phone/LinkedIn. | **Pre-funnel** | ✅ Built & running |
| **Atlas** | Engage & nurture borrowers. 5 AI agents. Email sequences. LinkedIn outreach. Voice follow-up (Retell AI). CRM sync. Ambassador management. | **Top of funnel** | ✅ Built & running |
| **Inspire** | Originate & close loans. 10-phase LOS: intake, application, sizing, quoting, 3rd-party reports, AI underwriting, pipeline management, tasks, inbox. | **Bottom of funnel** | 📋 Designed (7 PRDs, no code) |

---

## 2. The Critical Architectural Decision

### ❌ WRONG: Build a separate "pre-approval form" + Inspire Quick App

The original strategy designed a standalone "Get Pre-Approved in 3 Minutes" form with its own `deal-triage.js` scoring engine. Inspire's Phase 1 PRD defines a "Quick App" at `borrower.usdvcapital.com` with its own pre-qualification logic. **Building both is duplication.**

### ✅ RIGHT: Inspire Phase 1 IS the "Get Pre-Approved" form

```
BEFORE (duplicated):
  Strategy pre-approval form  →  deal-triage.js  →  Tier 1/2/3
  Inspire Quick App           →  pre-qual logic  →  Qualified/Disqualified

AFTER (unified):
  Inspire Phase 1 Quick App   →  Built-in pre-qual + deal triage  →  Routes to:
    Tier 1 (qualified)     →  Inspire Phase 2 Full App  →  Phase 3 Sizing
    Tier 2 (needs info)    →  Atlas nurture + Retell AI follow-up
    Tier 3 (poor fit)      →  Atlas long-term nurture sequence
```

**This means: Building Inspire Phase 1-2 IS building the pre-approval form.** One system, one form, one database. Atlas just drives traffic to it.

### What Changes in the Strategy

| Original Plan | Revised Plan |
|---------------|-------------|
| Build standalone `deal-triage.js` | Inspire Phase 1 has built-in pre-qual logic |
| Build standalone pre-approval form | Inspire Phase 1 Quick App IS the form at `borrower.usdvcapital.com` |
| Build standalone AI triage scoring | Inspire Phase 3 sizer replaces the triage (much more sophisticated) |
| Atlas creates contacts from form | Inspire creates deal records → syncs to Atlas via bridge |
| Sage generates "deal briefs" | Inspire Phase 7 generates full credit memos |

---

## 3. Unified Data Flow

### The Complete Borrower Journey

```
STAGE 1: DISCOVERY (Apex)
  DataTree import → 347K mortgages → entity resolution → 35K people
  Lead scoring → ICP classification → email/phone enrichment
  ↓
  [Top 1,000 scored leads pass to Atlas via bridge]

STAGE 2: OUTREACH (Atlas)
  Email sequences (A-E) → "Get Pre-Approved in 3 Minutes" CTA
  LinkedIn automation → 50/day connections → DM drip → pre-approval CTA
  markets.usdvcapital.com → SEO traffic → pre-approval CTA
  Retell AI → incomplete app follow-up
  Webinar → pre-approval CTA
  Ambassador referrals → pre-approval CTA
  DataTree mailer → QR code → pre-approval CTA
  ↓
  [ALL roads lead to borrower.usdvcapital.com — Inspire Phase 1]

STAGE 3: INTAKE & PRE-QUALIFICATION (Inspire Phase 1)
  Quick App form at borrower.usdvcapital.com
  Step 1: Contact info (name, email, phone)
  Step 2: Loan type (F&F / Bridge / GUC / DSCR)
  Step 3: Property state
  Step 4: Property value
  Step 5: Loan amount
  Step 6: Experience (deals in last 3 years)
  Step 7: Timeline (ASAP / 30 days / 60 days / 90+ / Exploring)
  ↓
  Pre-qualification engine:
    ├── QUALIFIED → Phase 2 Full Application
    │   └── Existing client? → OAuth login → data pre-fill from prior loans
    └── DISQUALIFIED → Friendly denial + Atlas newsletter enrollment
  ↓
  [Results sync to Apex (lead status) + Atlas (contact + sequence enrollment)]

STAGE 4: FULL APPLICATION (Inspire Phase 2)
  Product-specific tracks:
    ├── Fix & Flip / Bridge → property details, rehab scope, budget
    ├── Ground-Up Construction → lot, plans, budget, phases
    └── DSCR Rental → rental income, operating expenses, lease info
  Entity docs, PFS, guarantor info, experience track record
  ↓
  [Full app data feeds Phase 3 sizer automatically]

STAGE 5: SIZING & QUOTING (Inspire Phase 3-4)
  Auto-size via Eastview/ArchWest sizer logic
    ├── RTL Sizer: Borrower class (A+/A/B/C) → leverage limits → rate
    └── DSCR Sizer: FICO/LTV matrix → LLPA adjustments → rate
  Generate 1-5 quote options
  Borrower selects quote via branded page
  Auto-generate term sheet → Dropbox Sign → e-signature
  Deposit collection → Stripe payment
  ↓
  [Term sheet signed → deal enters underwriting pipeline]

STAGE 6: REPORTS & DILIGENCE (Inspire Phase 5-6)
  Auto-order: Credit (CRS API), Appraisal/Title/Flood (Single Source API)
  Insurance quotes (First Choice via email)
  AI document classification → auto-file to data room
  Diligence tracking → completion % per deal
  ↓
  [Retell AI follows up on missing documents via phone]

STAGE 7: AI ANALYSIS & CREDIT MEMO (Inspire Phase 7)
  Real-time document analysis as files arrive
  Red/Yellow/Green flag system:
    Green = requirement met
    Yellow = warning, may need exception
    Red = blocks closing
    Critical = OFAC/fraud (escalate immediately)
  Auto-generate 6-page credit memo
  ↓
  [Sage agent reviews exceptions + generates investor recommendation]

STAGE 8: PIPELINE & CLOSING (Inspire Phase 8)
  8-stage Kanban: Prospect → Application → Quote → Initial UW →
                  Processing → Underwriting → Closing → Funded
  SLA tracking: 3 weeks (RTL), 6 weeks (DSCR)
  Closing checklist per deal
  ↓
  [FUNDED → celebration! Revenue captured. CRM updated.]

STAGE 9: POST-CLOSE (Atlas)
  Funded borrower enters CRB cross-sell sequence (Month 4+)
  Ambassador follow-up (if referred)
  Commission payment processing
  Borrower enters "repeat client" track in Inspire (data pre-fill next loan)
  Review/testimonial request via Atlas
```

---

## 4. Agent Roles Across the Ecosystem

### The Agent Fleet — Who Does What, Where

```
┌──────────────────────────────────────────────────────────────────┐
│                      AGENT DEPLOYMENT MAP                        │
├──────────────────────────────────────────────────────────────────┤
│                                                                  │
│  APEX (Prospecting)                                             │
│  ┌─────────┐  ┌─────────┐                                      │
│  │  Scout  │  │  Sage   │                                       │
│  │ research│  │ analysis│                                       │
│  └────┬────┘  └────┬────┘                                       │
│       │            │                                             │
│  Lead enrichment   Market analysis                               │
│  LinkedIn research Deal count verification                       │
│  Competitive intel ICP classification                            │
│                                                                  │
│  ATLAS (Outreach & Orchestration)                               │
│  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐           │
│  │  Atlas  │  │  Flash  │  │  Maven  │  │   Kit   │           │
│  │  chief  │  │ content │  │LinkedIn │  │  infra  │           │
│  └────┬────┘  └────┬────┘  └────┬────┘  └────┬────┘           │
│       │            │            │            │                   │
│  Orchestrate all   Email copy   40-50/day    Build/maintain      │
│  agent workflows   Social posts connections   bridge scripts     │
│  Telegram reports  DM content   DM drips     System health       │
│  Campaign logic    Blog/SEO     Profile       Server.js          │
│                                  research     Automation          │
│                                                                  │
│  INSPIRE (Loan Origination)                                     │
│  ┌─────────┐  ┌─────────┐  ┌─────────┐                        │
│  │  Sage   │  │  Flash  │  │  Scout  │                         │
│  │   AI UW │  │ comms   │  │ reports │                         │
│  └────┬────┘  └────┬────┘  └────┬────┘                         │
│       │            │            │                                │
│  Document analysis Borrower     Third-party                      │
│  Credit memo gen   notifications report research                 │
│  Exception review  Status emails Market comp data                │
│  Flag evaluation   Task reminders Appraiser verification         │
│  Deal briefs       Doc requests                                  │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

### Agent Assignment Matrix

| Agent | Apex Role | Atlas Role | Inspire Role |
|-------|-----------|------------|-------------|
| **Atlas** | — | Chief of Staff: routes tasks, generates reports, manages campaigns | Orchestrator: monitors pipeline health, escalates stale deals |
| **Kit** | — | Infrastructure: bridge scripts, system health, server.js | Infrastructure: API integrations (Single Source, CRS, Stripe, Dropbox Sign) |
| **Scout** | Lead enrichment, LinkedIn research | Web research, competitive monitoring | Third-party report verification, market comp research |
| **Sage** | ICP classification, market analysis | Deal brief generation (from pre-approval data) | **PRIMARY:** AI underwriting, document analysis, credit memo generation, exception review |
| **Flash** | — | Email sequences, social posts, DM content, blog | Borrower notifications, status updates, document request emails, task reminders |
| **Maven** | — | LinkedIn automation (connections, DMs) | — (LinkedIn not relevant post-intake) |

### Key Insight: Sage Becomes the Underwriting Brain

Sage's role expands dramatically with Inspire:

```
TODAY (Atlas only):
  Sage = analytics summaries, investor report drafts, deal briefs

WITH INSPIRE:
  Sage = the AI underwriting engine
    ├── Analyze credit reports → FICO evaluation, trade line review
    ├── Analyze appraisals → value variance, comp support, condition
    ├── Analyze title → liens, encumbrances, zoning
    ├── Analyze insurance → coverage adequacy, mortgagee clause
    ├── Analyze entity docs → good standing, operating agreement
    ├── Analyze bank statements → liquidity, source of funds
    ├── Generate credit memo → 6-page summary with recommendations
    └── Evaluate exceptions → recommend approve/deny to Todd/Evan
```

This is the single most valuable agent role in the entire ecosystem. **Sage doing AI underwriting replaces a $100K+/year junior underwriter.**

---

## 5. Database & Integration Map

### Data Ownership — Who Owns What

```
┌──────────────────────────────────────────────────────────────────┐
│                      DATA ARCHITECTURE                           │
├──────────────────────────────────────────────────────────────────┤
│                                                                  │
│  APEX DATABASE (PostgreSQL / Supabase)                          │
│  Owner: Apex Intelligence                                        │
│  ┌──────────────────────────────────────────────────────┐       │
│  │ people (35K+)        │ lead_scores      │ entities   │       │
│  │ transactions (347K)  │ enrichments      │ campaigns  │       │
│  │ mortgages            │ lender_analysis  │ pipeline   │       │
│  └──────────────────────────────────────────────────────┘       │
│       │                                                          │
│       │ Apex→Atlas Bridge (apex-atlas-bridge.js)                │
│       ▼                                                          │
│  ATLAS DATABASE (SQLite / contacts.db)                          │
│  Owner: Atlas Agent System                                       │
│  ┌──────────────────────────────────────────────────────┐       │
│  │ contacts (14K+)     │ sequences    │ email_activity  │       │
│  │ linkedin_activity   │ cron_jobs    │ marketing_data  │       │
│  │ ghl_sync            │ hubspot_sync │ ambassador_data │       │
│  └──────────────────────────────────────────────────────┘       │
│       │                                                          │
│       │ All outreach CTAs → borrower.usdvcapital.com            │
│       ▼                                                          │
│  INSPIRE DATABASE (PostgreSQL / Supabase — SEPARATE PROJECT)    │
│  Owner: Inspire LOS                                              │
│  ┌──────────────────────────────────────────────────────┐       │
│  │ borrowers     │ entities       │ deals           │  │       │
│  │ guarantors    │ properties     │ sizing_results  │  │       │
│  │ quotes        │ term_sheets    │ rate_locks      │  │       │
│  │ reports       │ documents      │ doc_analysis    │  │       │
│  │ credit_memos  │ tasks          │ activity_log    │  │       │
│  │ invoices      │ payments       │ messages        │  │       │
│  │ pipeline      │ closing_items  │ sla_tracking    │  │       │
│  └──────────────────────────────────────────────────────┘       │
│       │                                                          │
│       │ Writeback (funded status, CRM IDs)                      │
│       ▼                                                          │
│  EXTERNAL CRMs                                                   │
│  ┌─────────────────────────────────────────────┐                │
│  │ GHL (GoHighLevel)  │  HubSpot              │                │
│  │ Deal pipeline      │  Contact management   │                │
│  └─────────────────────────────────────────────┘                │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

### Integration Points (What Connects to What)

| From | To | Method | Data | Trigger |
|------|----|--------|------|---------|
| **Apex → Atlas** | Bridge script | Cron (2hr/daily) | Top leads by score + ICP | `apex-atlas-bridge.js` |
| **Atlas → Inspire** | CTA links | All outreach | URL: `borrower.usdvcapital.com` | Email click, LinkedIn DM, webinar, QR code |
| **Inspire → Atlas** | Webhook/API | On Quick App submit | New contact + deal status | Phase 1 completion |
| **Inspire → Apex** | API writeback | On status change | Lead status (applied, qualified, funded) | Pipeline events |
| **Inspire → GHL** | API | On deal creation | Lead + deal stage | Phase 1 pre-qual |
| **Inspire → HubSpot** | API | On deal creation | Contact + deal | Phase 1 pre-qual |
| **Inspire → Single Source** | API | On deposit received | Appraisal/Title/Flood order | Phase 5 |
| **Inspire → CRS** | API | On SSN capture | Credit + background reports | Phase 5 |
| **Inspire → Dropbox Sign** | API | On quote selection | Term sheet e-signature | Phase 4 |
| **Inspire → Stripe** | API | On term sheet signed | Deposit collection | Phase 4 |
| **Atlas → Inspire** | Retell AI | On incomplete app | Follow-up call to complete form | Phase 1 abandonment |

---

## 6. What NOT to Build Twice

### Duplication Risks & Resolutions

| Risk | Duplicated In | Resolution |
|------|--------------|-----------|
| **Pre-approval form** | Strategy `deal-triage.js` + Inspire Phase 1 Quick App | **Build Inspire Phase 1 only.** It IS the pre-approval form. Atlas drives traffic to it. |
| **Deal scoring** | Strategy AI triage (0-100) + Inspire Phase 3 Sizer | **Use Inspire sizer.** It's far more sophisticated (borrower classification, investor guidelines, leverage limits). Strategy triage becomes a lightweight pre-screen BEFORE the full sizer. |
| **Contact creation** | Atlas creates from form + Inspire creates borrower record | **Inspire is source of truth for borrowers.** Sync new borrower back to Atlas contact + Apex person via webhook. |
| **Pipeline tracking** | Atlas CRM pipeline + Inspire Phase 8 Kanban | **Inspire Kanban is authoritative for active deals.** Atlas pipeline shows marketing funnel status. GHL/HubSpot get updates from Inspire. |
| **Document collection** | Atlas email follow-up + Inspire Phase 6 data room | **Inspire handles all doc collection post-application.** Atlas handles pre-application nurture only. |
| **Borrower communication** | Atlas email sequences + Inspire status notifications | **Clear handoff:** Atlas owns pre-application comms. Inspire owns post-application comms (via Flash agent). |
| **Credit analysis** | Strategy "Sage generates deal briefs" + Inspire Phase 7 AI analysis | **Inspire Phase 7 IS Sage.** Sage agent runs document analysis, credit memo generation, exception review — all within Inspire's framework. |

---

## 7. The Handoff Points

### The Three Critical Handoffs

```
HANDOFF 1: Apex → Atlas
─────────────────────────
WHEN:     Lead scores > 60, has email, target ICP
WHAT:     Person record with score, ICP, enrichment data
HOW:      apex-atlas-bridge.js (cron: 2hr priority, daily full)
THEN:     Atlas enrolls in email sequence A/B/E based on ICP

HANDOFF 2: Atlas → Inspire
─────────────────────────
WHEN:     Borrower clicks "Get Pre-Approved" CTA (any channel)
WHAT:     Borrower lands on borrower.usdvcapital.com (Inspire Phase 1)
HOW:      URL redirect with UTM params (source, campaign, medium)
THEN:     Inspire captures form data, runs pre-qual
          Inspire webhooks back to Atlas: new_application event
          Atlas pauses email sequence for this contact
          Atlas notifies Todd via Telegram if Tier 1 deal

HANDOFF 3: Inspire → Post-Close
─────────────────────────
WHEN:     Loan funded (Phase 8 → Funded stage)
WHAT:     Funded deal data (amount, type, borrower, dates)
HOW:      Webhook to Atlas + Apex
THEN:     Apex updates lead status to 'funded'
          Atlas enrolls borrower in:
            - Repeat client nurture
            - CRB cross-sell sequence (Month 4+, if DealCount ≥ 3)
            - Review/testimonial request
          Atlas tracks revenue attribution by source channel
```

---

## 8. Revised Implementation Priority Order

### The Correct Build Sequence

| Priority | What to Build | Why First | Effort |
|----------|--------------|-----------|--------|
| **1** | Apex→Atlas bridge (`apex-atlas-bridge.js`) | Enables outreach to 35K leads. No Inspire dependency. | 1-2 days |
| **2** | Atlas email sequences (A, B, E) | Drive traffic to pre-approval form. Can launch before Inspire is built. CTA points to landing page that says "coming soon" initially, then swaps to Inspire Phase 1. | 1 day |
| **3** | **Inspire Phase 1: Quick App** at `borrower.usdvcapital.com` | THE pre-approval form. This replaces our standalone form. Captures leads, runs pre-qual, creates deal records. | 3-5 days |
| **4** | Inspire→Atlas webhook (new application notification) | Syncs new applicants back to Atlas. Pauses sequences. Alerts Todd. | 4 hours |
| **5** | **Inspire Phase 2: Full Application** | Qualified leads complete full app by product type. Data feeds Phase 3. | 3-5 days |
| **6** | **Inspire Phase 3: Deal Sizer** | Auto-size deals. Replaces Excel. This is where the magic happens. | 3-5 days |
| **7** | **Inspire Phase 4: Quote & Term Sheet** | Generate quotes, e-sign term sheets, collect deposits via Stripe. | 3-5 days |
| **8** | `markets.usdvcapital.com` launch | SEO asset. Independent of Inspire. Can run in parallel. | 3 days |
| **9** | LinkedIn outreach engine | Independent of Inspire. Can run in parallel. | 1 day |
| **10** | Retell AI (inbound + incomplete app follow-up) | Needs Inspire Phase 1 live to detect incomplete apps. | 1 day |
| **11** | **Inspire Phase 5-6: Reports & Diligence** | Auto-order 3rd party reports. AI document classification. | 5-7 days |
| **12** | **Inspire Phase 7: AI Analysis & Credit Memo** | Sage-powered underwriting. The big differentiator. | 5-7 days |
| **13** | **Inspire Phase 8: Pipeline Dashboard** | Kanban board for active deals. SLA tracking. | 3-5 days |
| **14** | **Inspire Phase 9-10: Tasks & Inbox** | Task management + inbox triage. Polish. | 3-5 days |
| **15** | Ambassador briefing system + DataTree direct mail | Phase 3 of strategy. Revenue-funded. | 1-2 days |

### Parallel Tracks

```
TRACK A (Revenue Engine — Atlas):        TRACK B (Loan Processing — Inspire):
Week 1: Bridge + email sequences          Week 1: Inspire Phase 1 (Quick App)
Week 2: LinkedIn + markets.usdvcapital    Week 2: Inspire Phase 2 (Full App)
Week 3: Retell AI + ambassador recruit    Week 3: Inspire Phase 3 (Sizer)
Week 4: Content engine + webinar          Week 4: Inspire Phase 4 (Quote/Term Sheet)
                                           Week 5-6: Phase 5-6 (Reports/Diligence)
                                           Week 7-8: Phase 7 (AI Analysis)
                                           Week 8-10: Phase 8-10 (Pipeline/Tasks/Inbox)
```

**Track A can launch immediately** — email sequences just need a landing page that swaps to Inspire Phase 1 when ready.
**Track B builds the LOS** — each phase builds on the previous.
**Both tracks run in parallel** with Kit handling Track A infrastructure and a dedicated dev resource on Track B.

---

## 9. The Revenue Attribution Model

### How Do We Know What's Working?

Every loan that closes should be attributed back to its source:

```
SOURCE TRACKING:
  Email sequence A/B/E    → UTM: source=atlas, medium=email, campaign={sequence}
  LinkedIn DM             → UTM: source=atlas, medium=linkedin, campaign=dm_drip
  LinkedIn connection     → UTM: source=atlas, medium=linkedin, campaign=connection
  markets.usdvcapital.com → UTM: source=organic, medium=seo, campaign={market_page}
  Webinar                 → UTM: source=atlas, medium=webinar, campaign=good_leverage
  Ambassador referral     → UTM: source=ambassador, medium=referral, campaign={ambassador_id}
  DataTree mailer         → UTM: source=datatree, medium=direct_mail, campaign={batch_id}
  Google Ads              → UTM: source=google, medium=cpc, campaign={ad_group}
  Meta Ads                → UTM: source=meta, medium=cpc, campaign={ad_set}
  Organic/direct          → UTM: source=direct, medium=none

ATTRIBUTION CHAIN:
  Apex lead score + ICP → Atlas outreach channel → Inspire Quick App UTM →
  Deal created → Sized → Quoted → Funded → Revenue attributed to source

REPORT (Weekly, Todd):
  "Channel X generated Y applications, Z funded loans, $W revenue"
```

---

## 10. The 5-Person Operating Model

### How 4 People + AI Agents Run a $50MM/Month Origination Engine

| Person | Pre-Inspire Role | Post-Inspire Role |
|--------|-----------------|-------------------|
| **Todd** | CEO, sales calls, content | CEO, qualified calls only (Tier 1 deals with Sage-generated briefs), weekly content, ambassador briefings |
| **Evan** | Underwriter, sales calls | Senior underwriter: reviews AI-generated credit memos, handles exceptions, takes Tier 1 calls. Inspire handles 80% of underwriting automatically. |
| **Anthony** | Marketing, admin | Marketing manager: content distribution, ad management, SEO, ambassador onboarding. Monitors Atlas dashboard. |
| **Chuck** | Admin, data cleanup | Operations: monitors Inspire pipeline, follows up on stale deals, document collection, ambassador referral processing |
| **AI Agents** | Email, LinkedIn, research | Email, LinkedIn, research + **AI underwriting, document analysis, credit memos, borrower notifications, pipeline monitoring, report ordering, inbox triage** |

### The Math: How This Scales

```
WITHOUT INSPIRE:
  Todd/Evan → 120 calls/month → 14 funded loans → $140K revenue
  Every call requires manual qualification, manual sizing, manual UW

WITH INSPIRE:
  1,000+ pre-approval applications/month (all channels)
    → 200 qualified (Inspire Phase 1 pre-qual)
    → 100 complete full application (Phase 2)
    → 80 sized and quoted (Phase 3-4)
    → 60 signed term sheets with deposits (Phase 4)
    → 40 pass AI underwriting (Phase 7)
    → Todd/Evan review 40 credit memos (5 min each = 3.3 hours/month)
    → 30 reach closing (Phase 8)
    → 25 funded loans/month → $250K revenue

  Todd/Evan's time on qualified calls: ~10-15 calls/week (Tier 1 only)
  Todd/Evan's time on UW review: ~3 hours/month (AI does 80%)

  CAPACITY FREED: Todd focuses on content, strategy, CRB coaching
  CAPACITY FREED: Evan focuses on complex deals, new products, team building
```

---

## 11. Technology Stack Alignment

### Shared Infrastructure

| Component | Apex | Atlas | Inspire |
|-----------|------|-------|---------|
| **Runtime** | Next.js 16 / Node.js | Node.js (raw HTTP) | Next.js 16 / Node.js |
| **Database** | PostgreSQL (Supabase) | SQLite (contacts.db) | PostgreSQL (Supabase — separate project) |
| **Hosting** | VPS (pm2) | Docker (openclaw-wwww) | VPS (pm2) or Docker |
| **Auth** | — | — | Google OAuth |
| **AI** | codex exec (ChatGPT Pro) | codex exec (ChatGPT Pro) | codex exec (ChatGPT Pro) + Claude |
| **Email** | — | Resend (4 domains) | SendGrid (transactional) |
| **Payments** | — | — | Stripe |
| **E-Sign** | — | — | Dropbox Sign |
| **CRM** | — | GHL + HubSpot | → GHL + HubSpot (via Atlas sync) |
| **LinkedIn** | Unipile | Unipile | — |

### Shared Accounts (Don't Create Duplicates)

- **Supabase**: Use a SEPARATE project for Inspire (different schema, different data). Not the same project as Apex.
- **Stripe**: Single USDV Capital account. Inspire uses it for deposits.
- **Google OAuth**: Single project. Shared credentials across apps.
- **Resend/SendGrid**: Atlas uses Resend (marketing). Inspire uses SendGrid (transactional). No conflict.

---

*This document should be read alongside:*
- *01_Executive_Strategy_Memo.md — The "why" and high-level plan*
- *02_90_Day_Operating_Plan.md — Week-by-week execution*
- *03_Technical_Implementation_Spec.md — Atlas-specific scripts and automation*
- *Inspire Phase 1-10 PRDs — Detailed LOS specifications*
