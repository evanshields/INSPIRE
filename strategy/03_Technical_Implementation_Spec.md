# USDV Capital: Technical Implementation Spec
## Apex ↔ Atlas Bridge + Automation Scripts

**Date:** March 11, 2026
**Version:** 3.0
**Audience:** Engineering (Kit agent, Claude Code, Anthony)

---

## 1. Apex ↔ Atlas Bridge Architecture

### The Problem

Apex and Atlas are two separate systems with different databases, schemas, and primary keys:

| | Apex | Atlas |
|--|------|-------|
| Database | PostgreSQL (Supabase) | SQLite (contacts.db) |
| Primary key | `people.id` (UUID) | `contacts.primary_email` (string) |
| Record count | 35,000+ people | 14,359 contacts |
| Schema | 28+ fields (people table) | 28+ fields (contacts table) |
| Enrichment | Email, phone, LinkedIn, AI brief, ICP score | 7-source enrichment, CRM IDs, labels |
| CRM sync | None (Apex is standalone) | GHL + HubSpot bidirectional |

### The Solution: Bidirectional Sync Script

**File**: `apex-atlas-bridge.js` (runs in Atlas container)

```
Apex (PostgreSQL)                    Atlas (SQLite)
+------------------+                +------------------+
| people           |   BRIDGE       | contacts         |
| + lead_scores    | ============> | + enrichments    |
| + enrichments    |                | + sequences      |
| + campaigns      | <============ | + CRM IDs        |
| + pipeline       |                | + activity       |
+------------------+                +------------------+
```

### Data Flow

**Apex → Atlas (Primary Direction)**:
1. Query Apex for leads matching criteria (score > threshold, has email, target ICP)
2. For each lead, check if contact exists in Atlas by email
3. If not exists: create new contact in Atlas with mapped fields
4. If exists: update fields that Apex has newer data for
5. Tag contact with `source: apex`, `icp: [type]`, `apex_score: [score]`
6. Auto-enroll in appropriate email sequence based on ICP

**Atlas → Apex (Secondary Direction)**:
1. When Atlas records outreach activity (email sent, LinkedIn connected, call made), write status back to Apex
2. When deal moves through Atlas CRM pipeline, update Apex campaign_contacts status
3. When contact replies or books call, update Apex lead with outreach_status

### Field Mapping

| Apex Field (people + lead_scores) | Atlas Field (contacts) | Direction | Notes |
|-----------------------------------|----------------------|-----------|-------|
| `people.id` | `contacts.notes` (as `apex_id:UUID`) | Apex→Atlas | Store Apex ID for back-reference |
| `people.full_name` | `contacts.name` | Apex→Atlas | |
| `people.email` | `contacts.primary_email` | Apex→Atlas | Used as merge key |
| `people.phone` | `contacts.phone` | Apex→Atlas | |
| `people.city`, `people.state` | `contacts.addresses` (JSON) | Apex→Atlas | Serialize as JSON array |
| `people.linkedin_url` | `contacts.linkedin_url` | Apex→Atlas | |
| `lead_scores.total_score` | `contacts.labels` (add `score:XX`) | Apex→Atlas | Score as label |
| `lead_scores.icp_type` | `contacts.labels` (add `icp:type`) | Apex→Atlas | ICP as label |
| `lead_scores.activity_status` | `contacts.labels` (add `activity:status`) | Apex→Atlas | |
| `people.enrichment_status` | — | Apex→Atlas | Only sync enriched leads |
| `people.ai_brief` | `contacts.notes` (append) | Apex→Atlas | Prepend to existing notes |
| — | `contacts.ghl_id` | Atlas→Apex | Store in Apex for cross-reference |
| — | `contacts.hubspot_id` | Atlas→Apex | Store in Apex for cross-reference |
| campaign_contacts.status | `contacts.labels` (outreach status) | Bidirectional | |

### Deduplication Logic

```
1. Exact email match → merge (update existing Atlas contact)
2. If no email but same full_name + same state → flag for manual review (do NOT auto-merge)
3. If Apex lead has no email → skip (don't sync until enriched)
4. Track sync_id in both systems to prevent duplicate syncs
```

### Sequence Auto-Enrollment Rules (90-Day Lending Sprint)

| ICP Type | Score Range | Sequence | Vertical | Notes |
|----------|-----------|----------|----------|-------|
| portfolio_builder | 60+ | **Sequence A** — Good Leverage | lending | Priority 1 — highest revenue per loan |
| flipper | 60+ | **Sequence A** — Good Leverage | lending | Consolidated with portfolio builders (same sequence) |
| builder_developer | 50+ | **Sequence B** — Builder's Partner | lending | |
| crb_student | 60+ | **Sequence A** — Good Leverage (lending) | lending | **CRB students get LENDING sequence first** (not CRB invite) |
| Agent/Title/Insurance/Advisor | Any | **Sequence E** — Ambassador Program | partnering | Non-borrower professionals |
| Any | 80+ with 5+ entities | **Sequence A** — Good Leverage (lending) | lending | **Lending first, CRB upsell after funded loan** |

**Deferred to Month 4+ (after lending engine is self-sustaining):**
| ICP Type | Score Range | Sequence | Vertical |
|----------|-----------|----------|----------|
| USDV borrower with DealCount ≥ 3 | Any | **Sequence C** — CRB Blueprint | crb_education |
| Accredited investor flag OR CRB alumni | 80+ | **Sequence D** — Private Investor Briefing | capital_raising |

### Cron Schedule

| Job | Frequency | Direction | Batch Size |
|-----|-----------|-----------|-----------|
| Priority sync (score > 70) | Every 2 hours | Apex→Atlas | 100 leads |
| Full sync (score > 40) | Daily 3 AM EST | Apex→Atlas | 500 leads |
| Activity writeback | Every 30 min | Atlas→Apex | All new activity |
| Duplicate check | Daily 4 AM EST | Both | Full scan |

---

## 2. Automated Pre-Approval Form + AI Underwriting Triage

### The Zero-Touch Application Model

**The #1 CTA across all channels is "Get Pre-Approved in 3 Minutes"** — not "Book a Call." This is the critical shift that protects Todd and Evan's time while capturing 10x more leads.

### Pre-Approval Form Architecture

**URL**: `borrow.usdvcapital.com/apply` (or embedded on `usdvcapital.com/get-started`)
**Format**: Conversational multi-step form (Typeform-style, or built into existing borrow.usdvcapital.com)
**Time to complete**: 2-3 minutes (7 questions, progressive disclosure)

#### Form Fields (7 Steps)

**CRITICAL: Contact info MUST be Step 1.** If a user abandons at Step 3, Retell AI and email nurture sequences need name/email/phone to follow up. Collecting contact info last means abandoned forms are unrecoverable.

| Step | Question | Field | Type | Required |
|------|----------|-------|------|----------|
| 1 | **Let's get you pre-approved. First, your contact info:** | `name`, `email`, `phone` | Text inputs | Yes |
| 2 | What type of loan are you looking for? | `loan_type` | Select: Fix & Flip / DSCR Rental / Ground-Up Construction / Bridge / Not Sure | Yes |
| 3 | What state is the property in? | `property_state` | Select (50 states) | Yes |
| 4 | What's the estimated purchase price or property value? | `property_value` | Currency input ($100K - $10M range) | Yes |
| 5 | How much financing do you need? | `loan_amount` | Currency input | Yes |
| 6 | How many deals have you completed in the last 3 years? | `experience_level` | Select: 0 (first deal) / 1-2 / 3-5 / 6-10 / 10+ | Yes |
| 7 | When are you looking to close? | `timeline` | Select: ASAP / 30 days / 60 days / 90+ days / Just exploring | Yes |

**Abandonment recovery**: If a user completes Step 1 but abandons before Step 7, they are immediately entered into the Retell AI incomplete application follow-up queue. Their name/email/phone is captured, making them a recoverable lead.

**Optional (shown after submit, "Help us prepare your term sheet faster")**:
- Entity name (LLC/Corp)
- Property address (if known)
- Estimated rehab budget (for flips)
- Current DSCR or expected rental income (for DSCR)
- Credit score range

#### Form Submission Flow

```
Applicant submits form (2-3 min)
  |
  v
INSTANT: Apex AI Triage scores the deal
  |
  ├── TIER 1 (Score ≥ 70): Qualified deal
  │   → Show: "Great news! Based on your deal profile, you qualify for fast-track review."
  │   → Show: Calendly embed for Todd/Evan call
  │   → Email: Confirmation + deal brief + what to expect on the call
  │   → Atlas: Create contact, tag source=application, tier=1
  │   → Sage: Generate deal brief for Todd/Evan (auto-attached to calendar invite)
  │
  ├── TIER 2 (Score 40-69): Needs more info / borderline
  │   → Show: "Thank you! We're reviewing your application and will reach out within 24 hours."
  │   → Email: Confirmation + additional questions to strengthen application
  │   → Retell AI: Schedule follow-up call to gather missing details
  │   → Atlas: Create contact, tag source=application, tier=2, enroll in nurture
  │
  └── TIER 3 (Score < 40): Poor fit
      → Show: "Thank you for your interest. Based on current programs, we may not be the best fit,
              but we'd love to stay in touch as our products expand."
      → Email: Polite decline + helpful resources + "If your situation changes, apply again"
      → Atlas: Create contact, tag source=application, tier=3, enroll in long-term nurture
      → DO NOT book a call (protects Todd/Evan time)
```

#### AI Underwriting Triage Scoring

**File**: `deal-triage.js` (runs in Atlas container, called via webhook from form submission)

```
SCORING CRITERIA (0-100):

Market Quality (0-30 points):
  Tier 1 market (Tampa, Dallas, Atlanta, etc.)    = 30
  Tier 2 market (Nashville, Raleigh, etc.)         = 20
  Tier 3 market (stable secondary markets)         = 10
  Unknown/risky market                              = 0

Borrower Experience (0-25 points):
  10+ deals in 3 years                              = 25
  6-10 deals                                        = 20
  3-5 deals                                         = 15
  1-2 deals                                         = 8
  First deal                                        = 3

Loan-to-Value / Equity (0-25 points):
  LTV ≤ 65%                                         = 25
  LTV 65-75%                                        = 20
  LTV 75-80%                                        = 10
  LTV > 80%                                         = 0
  (Calculated from property_value vs loan_amount)

Deal Readiness (0-20 points):
  Timeline: ASAP                                    = 20
  Timeline: 30 days                                 = 15
  Timeline: 60 days                                 = 10
  Timeline: 90+ days                                = 5
  Timeline: Just exploring                           = 2

KNOCKOUT RULES (applied BEFORE scoring):
  Timeline = "Just exploring"  → AUTO-CAP at Tier 2 (max score treated as 69)
  Timeline = "90+ days"        → AUTO-CAP at Tier 2 (max score treated as 69)
  Loan amount < $100K          → AUTO-CAP at Tier 3 (below USDV minimums)
  No email provided            → Reject form (required field)

TIER THRESHOLDS (after knockout rules):
  Score ≥ 70  → Tier 1 (book call)
  Score 40-69 → Tier 2 (nurture + follow up)
  Score < 40  → Tier 3 (decline politely)

RATIONALE: Todd and Evan should ONLY take calls with borrowers ready to
transact within 60 days. "Just exploring" leads get nurtured until they
have a real deal. This prevents time-wasters from booking human calls
even if they score well on market, experience, and LTV.
```

#### Integration Points

| System | Action on Form Submit |
|--------|----------------------|
| **Apex** | Create/update person record with all form data + triage score |
| **Atlas** | Create contact, tag with tier + source, auto-enroll in appropriate sequence |
| **GHL** | Create lead in CRM, assign to Todd/Evan pipeline (Tier 1 only) |
| **HubSpot** | Create contact with deal stage |
| **Calendly** | Tier 1 → auto-show booking widget. Sage generates deal brief → attaches to calendar event notes |
| **Retell AI** | Tier 2 → schedule follow-up call within 24 hours to complete application |
| **Telegram** | Alert Todd for every Tier 1 application: "🔥 New qualified deal: {name}, {type}, ${amount}, {state}" |

---

## 3. `markets.usdvcapital.com` — SEO Conversion Architecture

### The Opportunity

20,000+ SEO-optimized pages targeting "[city] real estate investment" and "[state] hard money lender" long-tail keywords. This is the **highest-leverage, lowest-cost acquisition channel** — organic traffic at $0 marginal cost once indexed.

### Page Structure (StoryBrand Framework)

Every market page follows a consistent conversion-optimized template:

```
HEADER:
  "Real Estate Investment Financing in {City}, {State}"
  Subhead: "DSCR loans, fix-and-flip, bridge, and ground-up construction"

SECTION 1 — THE PROBLEM (Position the investor as the hero):
  "Finding reliable capital in {city} shouldn't be this hard."
  Pain points: slow approvals, unreliable lenders, hidden fees

SECTION 2 — THE GUIDE (Position USDV as the guide):
  "USDV Capital has funded ${volume} in {state} deals."
  Credibility: licensed, funded volume, investor count
  Key stats: close time, approval rate, repeat borrower %

SECTION 3 — THE PLAN (3-step simplicity):
  Step 1: Get pre-approved in 3 minutes (link to form)
  Step 2: Receive your term sheet within 48 hours
  Step 3: Close your deal with certainty

SECTION 4 — MARKET DATA:
  {city} market snapshot from Apex data:
  - Median home price, YoY change
  - Rental vacancy rate
  - Home price appreciation
  - Population/job growth
  - DSCR market metrics

SECTION 5 — LOAN PROGRAMS:
  Cards for each product: DSCR, Fix & Flip, Bridge, GUC
  Each with: rate range, LTV, terms, min experience

CTA (STICKY FOOTER + IN-PAGE):
  ████████████████████████████████████████████
  █  GET PRE-APPROVED IN 3 MINUTES  →  [APPLY NOW]  █
  ████████████████████████████████████████████
```

### Internal Linking Strategy

| Source | Link Target | Anchor Text |
|--------|-----------|-------------|
| Blog posts on usdvcapital.com | Relevant `markets.usdvcapital.com/{city}` page | "See {city} market data" |
| YouTube video descriptions | State-level market page | "Get financing for your {state} deal" |
| LinkedIn articles/posts | City-level page | "{City} real estate financing" |
| Email sequences (all) | Borrower's state market page (personalized) | "See current rates in {state}" |
| Ambassador shared content | Relevant city page | "Learn about {city} lending" |
| Webinar follow-up emails | Market page for registrant's state | "Market update: {state}" |

### SEO Technical Requirements

| Requirement | Implementation |
|------------|---------------|
| Sitemap.xml | Auto-generated, submitted to Google Search Console |
| Schema markup | LocalBusiness + FinancialProduct JSON-LD on every page |
| Page speed | Static generation, CDN (Cloudflare), <2s load time |
| Mobile responsive | Required — 60%+ of RE investor traffic is mobile |
| Canonical URLs | `https://markets.usdvcapital.com/{state}/{city}` |
| Meta descriptions | Unique per page: "Get pre-approved for {product} loans in {city}, {state}. Close in 28 days." |
| Internal links per page | 3-5 links to related cities in same state + 1 link to state overview |

### SEO KPIs (Track in Google Search Console)

| Metric | Month 1 | Month 2 | Month 3 | Month 6 |
|--------|---------|---------|---------|---------|
| Pages indexed | 100+ | 500+ | 2,000+ | 10,000+ |
| Organic impressions/month | — | 1,000 | 5,000 | 50,000 |
| Organic clicks/month | — | 50 | 500 | 5,000 |
| Organic pre-approval applications | — | 1 | 5 | 30+ |
| Cost per organic application | $0 | $0 | $0 | $0 |

---

## 4. Email Sequence Specifications

**Full email copy**: See `USDV_EmailSequences.md` for complete, production-ready email content for all 5 sequences (20 emails total with full body copy, subject lines, preview text, and compliance footers).

**Below is the structural overview with cadence, triggers, and suppression logic.**

### Sequence A: "Good Leverage" (Lending — ICP 1 Flippers + ICP 2 Portfolio Builders)

**Vertical**: `lending`
**Send from**: `todd@borrow.usdvcapital.com`
**Enrollment trigger**: Apex→Atlas sync, ICP = flipper OR portfolio_builder, score > 60

| # | Day | Subject | Strategy | CTA |
|---|-----|---------|----------|-----|
| A-1 | 1 | What's actually happening in [Market] right now | Market intelligence — personalized data for their state. Position USDV as data-driven. No pitch. | Reply with what you're working on, or **Get pre-approved** |
| A-2 | 4 | We just funded a deal in [Market] — here is how it worked | Case study — specific deal ($285K flip, term sheet in 4 hours, funded day 9, $41K profit) | **Get pre-approved in 3 min** |
| A-3 | 8 | Zero origination points on your first DSCR loan with USDV | Grand Slam Offer — zero points DSCR, 0.5 off flip/bridge, 0.5 + 3-day draw for GUC. Expires April 30. | **Get pre-approved** (reference this email) |
| A-4 | 13 | What [BorrowerName] said after closing with USDV | Social proof — real borrower testimonial. "I have used 6 lenders. This was different." | **Get pre-approved in 3 min** |
| A-5 | 18 | Last email from me for a while, [FirstName] | Direct close — acknowledge they've seen emails. 3 possible reasons. Easy final CTA. P.S. re: offer expiry. | **Get pre-approved in 3 min** |

**Variables from Apex**: `[FirstName]`, `[Market]`, `[State]`, `[ICP_Type]`, `[DealCount]`, `[LoanType]`

### Sequence B: "Builder's Partner" (Lending — ICP 3 Builders)

**Vertical**: `lending`
**Send from**: `todd@borrow.usdvcapital.com`
**Enrollment trigger**: Apex→Atlas sync, ICP = builder_developer, score > 50

| # | Day | Subject | Strategy | CTA |
|---|-----|---------|----------|-----|
| B-1 | 1 | The draw problem that kills construction projects (and how we solved it) | Pain point lead — 14-21 day draws vs. USDV 3-day commitment in writing | **Get pre-approved** |
| B-2 | 5 | Get pre-approved before you close on the land | Pre-approval as competitive advantage — confirmed amount, term sheet, draw schedule | **Get pre-approved in 3 min** |
| B-3 | 10 | How the best builders in [State] are structuring their pipeline | Portfolio approach — 3-5 projects simultaneously, operator-level underwriting | **Get pre-approved in 3 min** |
| B-4 | 16 | 0.5 points off your first ground-up loan — offer expires April 30 | Direct offer — Grand Slam + 3-day draw. One-time mention. | **Get pre-approved** |

### Sequence C: "Capital Raising Blueprint" (CRB — Backend Upsell to Funded Borrowers)

**Vertical**: `crb_education`
**Send from**: `todd@grow.usdvcapital.com`
**Enrollment trigger**: **Month 4+ ONLY** — Apex DealCount ≥ 3, tagged as USDV borrower
**Note**: This sequence is DEFERRED during the 90-day lending sprint. It activates only for borrowers who have successfully closed 1+ loans with USDV.

| # | Day | Subject | Strategy | CTA |
|---|-----|---------|----------|-----|
| C-1 | 1 | You've closed [DealCount] deals. Most investors at your stage start asking the same question. | Pattern recognition — "What if I didn't need someone else's money?" | CRB Strategy Session ($1K) |
| C-2 | 5 | From borrower to fund manager in 14 months | Alumni story — Marcus raised $1.4MM from 9 investors after CRB | CRB Strategy Session ($1K) |
| C-3 | 10 | Webinar: "How to raise your first $1M from people you already know" | Free 45-min webinar on autopilot (Tue noon, Thu 7pm, Sat 10am EST) | Webinar registration |
| C-4 | 17 | One question, [FirstName] | Direct ask — "Is raising capital on your radar?" Respectful opt-out offer. | CRB Strategy Session or reply |

### Sequence D: "Private Investor Briefing" (506(c) — Backend, Deferred)

**Vertical**: `capital_raising`
**Send from**: `todd@invest.usdvcapital.com`
**Enrollment trigger**: **Month 4+ ONLY** — Apex investor_flag = true OR CRB alumni

| # | Day | Subject | Strategy | CTA |
|---|-----|---------|----------|-----|
| D-1 | 1 | $1.3B+ funded. 10,000+ loans. Here is what we are building next. | Track record + 506(c) overview: Blue (12%) / Green (3-10x), $100K minimum | Webinar B registration |
| D-2 | 6 | Inside USDV's loan book: what the numbers actually look like | Full portfolio transparency: 68% avg LTV, <1.2% default rate, geographic distribution | Webinar B registration |
| D-3 | 12 | Reminder: Private investor briefing | Agenda preview: structure, portfolio, risk, process, Q&A | Webinar B link |
| D-4 | 19 | [FirstName], I would like to speak with you directly | Personal invitation — 30-min call, 4/week. Not a pitch, a fit conversation. | Todd's Calendly (investor calls) |

### Sequence E: "Ambassador Program" (Partner Recruitment)

**Vertical**: `partnering`
**Send from**: `todd@partner.usdvcapital.com`
**Enrollment trigger**: ICP = Agent/Title/Insurance/Advisor, not a borrower

| # | Day | Subject | Strategy | CTA |
|---|-----|---------|----------|-----|
| E-1 | 1 | A simple way to earn on every real estate investor you know | Referral opportunity: 25% commission (37.5 bps), no licensing, just name/email/phone | Ambassador application |
| E-2 | 5 | What 3 referrals per month looks like over a year | The math: 1 funded/mo × $450K × 37.5bps = $1,688/mo = $20,250/yr | Ambassador application |
| E-3 | 11 | One question before I stop reaching out | Direct ask: "Do you have investors who need financing right now?" | Reply with referral or apply |

### Sequence Trigger Logic

| Sequence | Trigger Condition | Suppression Rule |
|----------|-------------------|-----------------|
| A | Apex ICP = 1 or 2, lead score > 60, not in active sequence | Suppress if in Sequence B, C, D |
| B | Apex ICP = 3 (Builder), lead score > 50 | Suppress if in Sequence A, C, D |
| C | Apex DealCount ≥ 3, tagged as USDV borrower, **Month 4+ only** | Suppress if already enrolled in CRB |
| D | Apex investor_flag = true OR CRB alumni, **Month 4+ only** | Suppress if already committed investor |
| E | ICP = Agent/Title/Insurance/Advisor, not a borrower | Suppress if already an Ambassador |

**Global suppression rules:**
- Anyone who replies to any email → remove from automated sequence, flag for human follow-up in Atlas
- Anyone who submits the pre-approval form → pause sequence, notify Evan/Todd
- Anyone who clicks "unsubscribe" → remove immediately from all sequences, log in Apex

### Sequence: "Ambassador Welcome" (Partners)

**Vertical**: `partnering`
**Send from**: `todd@partner.usdvcapital.com`
**Enrollment trigger**: Ambassador sign-up via partner.usdvcapital.com

| # | Day | Subject | Content Summary | CTA |
|---|-----|---------|----------------|-----|
| 1 | 0 | Welcome to the USDV Ambassador program, {first_name} | Welcome + how it works. Referral link. Commission structure (25%). Simple: give us a name + email + phone. | Access your dashboard (link) |
| 2 | 3 | How our top ambassadors earn $10K+/month | Success stories. Math: 5 referrals/month × $2,000 = $10K. Who are ideal referrals (RE investors, builders, landlords). | Share your referral link (link) |
| 3 | 7 | This week's featured deal — share with your network | Anonymized deal of the week. Give ambassadors content to share. | Forward to a connection who invests in RE |
| 4 | 14 | Your first 2 weeks: here's your referral activity | Personalized stats (even if zero). Encouragement. Tips. | Refer your first borrower (link) |

### Monthly Ambassador Briefing (Ongoing Activation)

**Format**: 30-minute live or eWebinar briefing, hosted by Todd or Evan
**Schedule**: First Wednesday of each month, 12 PM EST
**Audience**: All active ambassadors

**Briefing Agenda**:
1. **What we're funding this month** — loan types, target markets, deal size sweet spots (5 min)
2. **What a good referral looks like right now** — specific borrower profiles, red flags to avoid (10 min)
3. **Deal of the month** — anonymized recent close, showing the referral-to-funded timeline (5 min)
4. **Ambassador leaderboard** — top referrers, commission payouts, recognition (5 min)
5. **Q&A** — live questions from ambassadors (5 min)

**Why this matters**: Ambassadors who know what USDV is actively funding will refer higher-quality leads. Without regular training, referral quality degrades within 60 days as ambassadors forget the specifics. This briefing doubles referral quality and keeps ambassadors engaged.

---

## 5. Retell AI Voice Agent Configuration

### Inbound Call Flow

**Trigger**: Call to USDV main number (forwarded when Todd/Evan unavailable)

```
GREETING:
"Thank you for calling USDV Capital. I'm an AI assistant helping
connect you with our lending team. I should let you know upfront
that I'm an AI — you can say 'stop' at any time or press zero to
reach a person directly. How can I help you today?"

QUALIFICATION BRANCH:
If caller mentions: loan, financing, funding, money, capital, deal
  → LENDING QUALIFICATION
If caller mentions: invest, returns, fund, shares, accredited
  → INVESTOR ROUTING
If caller mentions: partner, ambassador, referral, commission
  → PARTNER ROUTING
If unclear:
  → "Are you looking to borrow capital for a real estate deal,
     invest in our fund, or learn about our partner program?"

LENDING QUALIFICATION:
"Great — I can help get you started. Let me ask a few quick questions
so our team can prepare for your call:

1. What type of property are you financing?
   (fix and flip, rental, ground-up construction, bridge)
2. What's the approximate loan amount you're looking for?
3. What state is the property in?
4. Have you done deals like this before? If so, roughly how many?

[Collect answers]

Based on what you've told me, this sounds like a great fit for our
{product} program. I'd like to schedule a call with {Evan/Todd} —
they can review your deal specifics and get you a term sheet within
48 hours. I have availability {next available slots}. What works
for you?"

BOOKING:
→ Book via Calendly API
→ Send confirmation SMS + email via Atlas
→ Create contact in Atlas with call summary
→ Tag: source=inbound_call, qualified=true, product={type}

AFTER-HOURS:
"Our team is currently away, but I'd love to capture your information
so we can call you back first thing tomorrow. Can I get your name,
best phone number, and a brief description of your deal?"
→ Create contact in Atlas, tag urgent=true
→ Send Telegram alert to Todd
```

### Outbound: Incomplete Application Follow-Up

**Trigger**: Cron job, calls leads who started but didn't complete the pre-approval form, OR Tier 2 applicants who need more info

```
SCENARIO A — INCOMPLETE APPLICATION:
"Hi {first_name}, this is an AI assistant calling from USDV Capital.
I'm reaching out because you started a pre-approval application on
our website but it looks like you didn't finish. I should let you
know I'm an AI — you can say 'stop' at any time.

I can actually help you complete it right now over the phone if you
have about 2 minutes. Would you like to do that?"

[If yes]
"Great! I just need a few more details to get your application to
our underwriting team:

[Ask only the fields they didn't complete]

Perfect — I've completed your application. Based on what you've
told me, this looks like a strong fit for our {product} program.
I'd like to schedule a quick call with our team to review your
term sheet. I have availability {next slots}. What works?"

[If qualified → book call with Todd/Evan, generate deal brief]

[If no/not ready]
"No problem at all. Your partial application is saved — you can
finish it anytime at borrow.usdvcapital.com. Have a great day."
→ Tag: incomplete_application, schedule retry in 7 days

SCENARIO B — TIER 2 APPLICANT (needs more info):
"Hi {first_name}, this is an AI assistant from USDV Capital.
Thank you for your pre-approval application. I'm calling because
we need a couple more details to finalize your review. I'm an AI
assistant — you can say 'stop' at any time.

Do you have about 90 seconds?"

[If yes → gather: entity info, credit range, property details]
[If now qualifies as Tier 1 → book call]
[If still Tier 2 → "We'll have someone review and reach out within 48 hours"]

SCENARIO C — WARM LEAD NUDGE (opened 3+ emails, no application):
"Hi {first_name}, this is an AI assistant from USDV Capital.
I'm reaching out because you've been checking out our lending
programs. I should let you know I'm an AI — say 'stop' anytime.

Quick question — are you currently working on a real estate deal
that needs financing?"

[If yes → walk them through pre-approval questions on the phone]
[If qualified → "I've submitted your pre-approval. You'll get a
response within 24 hours, and if it's a fit, we'll schedule a call
with our lending team."]

[If no/not interested]
"No worries. If anything changes, you can always apply at
borrow.usdvcapital.com. Have a great day."
→ Tag: not_interested, remove from call list
```

### Compliance Checklist (Every Call)

- [x] AI identity disclosed within first 10 seconds
- [x] Opt-out offered ("say stop at any time")
- [x] Opt-out processed within 2 seconds if requested
- [x] Only calling leads who have opted in (form starters have explicit consent; email openers = implied interest for Scenario C only)
- [x] Business purpose calls only (not consumer)
- [x] Company identification provided
- [x] Call recordings stored for compliance review
- [x] **Primary use case: incomplete application follow-up** (strongest consent basis — they started an application)
- [x] **Warm lead nudge (Scenario C) limited to**: leads who opened 3+ emails AND are in a Tier 1/2 market

---

## 6. LinkedIn Automation Specification

### Daily Workflow (`linkedin-outreach-engine.js`)

```
06:00 EST — Atlas job #40 runs: sync LinkedIn connections via Unipile
06:30 EST — Bridge query: get next 40-80 un-connected leads from Apex
             sorted by: lead_score DESC, icp_type priority
             filter: has_linkedin_url = true, connection_status != 'connected'
07:00 EST — Begin sending connection requests via Unipile API
             - 40/day in Phase 1, scale to 50/day max in Phase 3 (capped for account safety)
             - Randomized delay: 30-90 seconds between requests
             - Personalized note based on ICP template
08:00 EST — Atlas job #39 runs: generate DM worklist
             - Query: connected in last 3-14 days, no DM sent yet
             - Prioritize by score
             - Generate personalized DM content via Flash
09:00-17:00 — Send DMs to connected leads (drip: Day 3, Day 7, Day 14)
             - Max 15 DMs/day (conservative, well under 100 limit)
             - Track in linkedin_activity table
20:00 EST — Daily report to Todd via Telegram:
             - Connections sent / accepted / pending
             - DMs sent / replied
             - Hot leads (replied with interest)
```

### Connection Note Templates

**ICP 2 (Portfolio Builder)**:
> Hey {first_name} — I see you're building a rental portfolio in {state}. We're a DSCR lender that actually understands buy-and-hold investors. Would love to connect.

**ICP 1 (Flipper)**:
> {first_name}, noticed your fix-and-flip work in {state}. USDV funds flips with a 28-day close guarantee. Always good to connect with active investors.

**ICP 3 (Builder)**:
> {first_name}, your construction projects in {state} caught my attention. We fund ground-up with a 3-day draw commitment. Would value the connection.

### DM Drip Sequence (Post-Connection)

**Day 3 — Value First**:
> Thanks for connecting, {first_name}. Quick question — are you actively looking at deals in {state} right now? We've been tracking the market data closely and {state} is showing {positive_metric} which is interesting for {icp_context}.

**Day 7 — Case Study**:
> {first_name}, thought you might find this useful — we just funded a {loan_type} deal in {state} for ${amount}. Closed in {days} days. Happy to share more details if you're working on something similar.

**Day 14 — Soft CTA**:
> {first_name}, if you ever have a deal you'd like us to look at, I can get you pre-approved in about 3 minutes: {pre_approval_link}. No obligation — you'll get a term sheet within 48 hours if it's a fit.

### Safety Controls

| Control | Setting |
|---------|---------|
| Max connections/day | 40 (Phase 1), 50 (Phase 2+3) — **capped at 50 for account safety** |
| Max DMs/day | 15 |
| Min delay between actions | 30 seconds |
| Max delay between actions | 90 seconds |
| Daily action window | 7 AM - 6 PM EST (simulate human hours) |
| Weekend activity | Reduced to 20 connections/day |
| Auto-throttle trigger | Acceptance rate drops below 12% |
| Auto-pause trigger | Any LinkedIn warning or restriction |
| Fallback if restricted | Switch to email-only for 14 days |

---

## 7. Content Engine Specification

### Weekly Content Pipeline

```
INPUT: Todd records 30-60 min video (Tuesday)
  |
  v
PROCESSING (Anthony, same day):
  1. Upload to Opus Clip → auto-generates 8-12 short clips
  2. Select best 6-8 clips for distribution
  3. Add captions (Opus Clip auto-generates)
  |
  v
DISTRIBUTION (Anthony + Atlas, Wed-Fri):
  - YouTube Shorts: 2-3 clips (Wed, Thu, Fri)
  - LinkedIn video posts: 2-3 clips (Wed, Thu, Fri)
  - Instagram Reels: 2-3 clips (Wed, Thu, Fri)
  - Full video → YouTube channel
  |
  v
REPURPOSING (Flash agent, same week):
  - 3 LinkedIn text posts derived from video topics
  - 1 email newsletter ("Good Leverage Weekly")
  - 1 blog post for usdvcapital.com (SEO)
  - 2 BiggerPockets forum responses using video insights
  |
  v
LIVE STREAM (Todd, Wednesday 7 PM):
  - StreamYard → YouTube Live + LinkedIn Live
  - Recording → Opus Clip → more clips (Thursday processing)
```

### Content Calendar Template

| Week | Video Topic | ICP Target | Funnel |
|------|-------------|-----------|--------|
| 1 | "Austin vacancy is 14% but it's still U-Haul's #3 growth metro" | ICP 1+2 | Lending |
| 2 | "How I would structure a 10-door DSCR portfolio in {Tier 1 market}" | ICP 2 | Lending |
| 3 | "Ground-up construction: the numbers behind a profitable infill SFR" | ICP 3 | Lending |
| 4 | "From borrower to fund manager: why 3-deal investors should think bigger" | All → CRB | CRB |
| (repeat cycle with new markets/topics) | | | |

---

## 8. Campaign Status Model

### Lead Lifecycle (Apex → Atlas → CRM)

```
APEX:
  not_synced → synced_to_atlas → outreach_active → responded → pre_approval_started
  → pre_approval_completed → triage_tier_1 → call_booked → funded
  → pre_approval_completed → triage_tier_2 → nurture → (re-evaluate)
  → pre_approval_completed → triage_tier_3 → declined → long_term_nurture
  → not_interested → archived

ATLAS:
  new_contact → sequence_enrolled → email_1_sent → email_2_sent → ... →
  → clicked_pre_approval → application_started → application_completed →
    → tier_1 → call_booked → funded
    → tier_2 → follow_up_call → (reclassify)
    → tier_3 → polite_decline → long_term_nurture
  → replied (negative) → unsubscribed
  → no_response → re-engage_sequence (after 60 days)
  → application_incomplete → retell_follow_up → (complete or abandon)

CRM (GHL):
  New Lead → Contacted → Pre-Approval Submitted → Tier 1 Qualified →
  Call Booked → Processing → Approved → Funded → Lost
```

### Status Sync Rules

| Event in Atlas | Update in Apex |
|---------------|---------------|
| Email opened (2+ times) | outreach_status = 'engaged' |
| Email replied (positive) | outreach_status = 'responded' |
| **Pre-approval form started** | outreach_status = 'pre_approval_started' |
| **Pre-approval form completed** | outreach_status = 'pre_approval_completed', triage_tier = 1/2/3 |
| **Triage: Tier 1** | outreach_status = 'qualified_tier_1' |
| Call booked via Calendly (Tier 1 only) | outreach_status = 'booked' |
| **Retell AI completed incomplete app** | outreach_status = 'pre_approval_completed' (re-triage) |
| Loan funded | outreach_status = 'funded' |
| Unsubscribed | outreach_status = 'opted_out' |
| LinkedIn connected | linkedin_connection_status = 'connected' |
| **Organic lead from markets.usdvcapital.com** | source = 'organic_seo', landing_page = '{market_page_url}' |

---

## 9. Reporting Specification

### Daily Telegram Report (Atlas → Todd, 8 AM EST)

```
📊 USDV Lending Engine — Daily Report
Date: {date}

OUTREACH
• Emails sent: {count} | Opens: {count} ({rate}%)
• LinkedIn connections sent: {count} | Accepted: {count}
• DMs sent: {count} | Replies: {count}

PRE-APPROVAL APPLICATIONS (Key Metric)
• Applications started: {count}
• Applications completed: {count} ({completion_rate}%)
• Tier 1 (qualified): {count} → Calendly links shown
• Tier 2 (needs info): {count} → Retell follow-up scheduled
• Tier 3 (poor fit): {count} → Polite decline sent

VOICE AGENT (Retell AI)
• Incomplete app follow-up calls: {count} | Completed: {count}
• Warm lead nudge calls: {count} | Applications started: {count}
• Inbound calls handled: {count}

PIPELINE
• New booked calls (Tier 1 only): {count}
• Active deals in pipeline: {count} (${total_value})
• Deals funded this month: {count} (${funded_value})

SEO (markets.usdvcapital.com)
• Pages indexed: {count}
• Organic impressions (7-day): {count}
• Organic clicks (7-day): {count}
• Organic applications: {count}

HIGHLIGHTS
• 🔥 Hot lead: {name} in {state}, {icp}, score {score} — Tier 1 application
• 📞 {count} qualified calls scheduled for today

AMBASSADOR
• New sign-ups: {count}
• Referrals received: {count}
```

### Weekly Summary Report (Atlas/Sage → Todd, Friday 8 AM)

Comprehensive version of daily report with:
- Week-over-week trends
- Channel comparison (which channel generating most booked calls)
- ICP comparison (which ICP converting best)
- Offer comparison (which Grand Slam variant getting most responses)
- Recommendations from Sage agent

---

## 10. Implementation Priority Order

| Priority | Script/Task | Dependencies | Est. Effort |
|----------|------------|-------------|-------------|
| **1** | `apex-atlas-bridge.js` — bidirectional sync | Apex API access from Atlas container | 1-2 days |
| **2** | **Automated pre-approval form on `borrow.usdvcapital.com`** | Form builder + webhook to Apex | 1 day |
| **3** | **`deal-triage.js` — AI underwriting triage scoring** | Pre-approval form live | 4 hours |
| **4** | Email sequences (Good Leverage, Speed Guarantee) — all CTAs → pre-approval form | Bridge operational | 1 day (Flash drafts + Todd reviews) |
| **5** | **`markets.usdvcapital.com` launch** (3-day sprint) | DNS + infrastructure | 3 days |
| **6** | `linkedin-outreach-engine.js` — daily automation | Bridge + Unipile (already working) | 1 day |
| **7** | Retell AI inbound call flow | Retell account + USDV phone number | 2-3 hours |
| **8** | `daily-growth-report.js` — Telegram reporting | Bridge + sequences running | 4 hours |
| **9** | Retell AI outbound — incomplete application follow-up | Inbound working + form data | 4 hours |
| **10** | `ambassador-automation.js` — onboarding sequence | Ambassador sign-up flow | 1 day |
| **11** | Content calendar automation | Opus Clip + StreamYard accounts | 2 hours setup |
| **12** | `webinar-follow-up.js` — post-webinar sequences | eWebinar account + Webinar recorded | 4 hours |
| **—** | ~~`crb-pipeline.js` — cross-sell identification~~ | **Deferred to Month 4+** | — |

---

## 11. Infrastructure Requirements

### Network Access

| From | To | Port | Purpose |
|------|-----|------|---------|
| Atlas container | Apex Supabase PostgreSQL | 5432 | Bridge sync |
| Atlas container | Retell AI API | 443 | Voice agent |
| Atlas container | eWebinar API | 443 | Webinar data |
| Atlas container | Calendly API | 443 | Booking data |
| Atlas container | Unipile API | 443 | LinkedIn (already configured) |
| Atlas container | Resend API | 443 | Email sending (already configured) |
| Atlas container | GHL API | 443 | CRM sync (already configured) |
| Atlas container | HubSpot API | 443 | CRM sync (already configured) |

### Environment Variables (add to Atlas .env)

```
# Apex Bridge
APEX_SUPABASE_URL=https://zavgfmjjsoobxyzpfmhl.supabase.co
APEX_SUPABASE_KEY=<service_role_key>

# Retell AI
RETELL_API_KEY=<to_be_configured>
RETELL_AGENT_ID=<to_be_configured>

# eWebinar (Phase 2)
EWEBINAR_API_KEY=<to_be_configured>

# Calendly
CALENDLY_API_KEY=<to_be_configured>
CALENDLY_EVENT_URI=<to_be_configured>

# HeyGen (Phase 2)
HEYGEN_API_KEY=<to_be_configured>
```

### New Cron Jobs (add to cron-jobs.json)

| ID | Name | Schedule | Type |
|----|------|----------|------|
| 41 | Apex→Atlas Priority Sync | Every 2 hours | endpoint: /api/bridge/sync?priority=high |
| 42 | Apex→Atlas Full Sync | Daily 3:00 AM EST | endpoint: /api/bridge/sync?priority=all |
| 43 | Atlas→Apex Activity Writeback | Every 30 min | endpoint: /api/bridge/writeback |
| 44 | LinkedIn Outreach Engine | Daily 7:00 AM EST | command: node linkedin-outreach-engine.js |
| 45 | Daily Lending Report | Daily 8:00 AM EST | command: node daily-growth-report.js |
| 46 | **Retell Incomplete App Follow-Up** | Daily 10:00 AM EST | command: node retell-app-followup.js |
| 47 | Ambassador Activity Report | Weekly Monday 8:00 AM EST | command: node ambassador-report.js |
| 48 | **Deal Triage Processing** | Every 5 min | endpoint: /api/triage/process (scores new applications) |
| 49 | **SEO Index Monitor** | Weekly Sunday 8:00 AM EST | command: node seo-monitor.js (Google Search Console API) |

---

*This spec is ready for implementation. Priorities 1-3 (Apex↔Atlas bridge, pre-approval form, AI triage) can begin immediately. Priority 5 (markets.usdvcapital.com) should launch within the first 3 days.*
