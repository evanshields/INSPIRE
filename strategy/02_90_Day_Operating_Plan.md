# USDV Capital: 90-Day Operating Plan
## Internal Execution Document

**Date:** March 11, 2026
**Version:** 3.0
**Primary Metric:** Funded loan volume from automated pipeline
**Critical Constraint:** Lending funnel ONLY for 90 days. CRB and Capital Raising deferred to Month 4+.

---

## Operating Reality

| Constraint | Value |
|-----------|-------|
| People who can close loans | 2 (Todd + Evan) |
| Max qualified calls/month | ~120 (60 each, alongside other work) |
| Max funded loans/month (at 12% close) | ~14 from calls alone |
| Marketing budget (Month 1) | $0 |
| Marketing budget (Month 2+) | ~$2-5K (funded by March closings) |
| Marketing budget (Month 3+) | ~$7-12K (funded by pipeline revenue) |
| Execution bandwidth | Anthony (marketing) + Chuck (admin) |
| AI execution | Atlas agents (5 core + specialists), $0/month |

---

## Phase 1: Foundation (Weeks 1-4) — $0 Spend

### Week 1: Build the Bridge + Launch Pre-Approval + Deploy SEO

| Day | Task | Owner | Deliverable |
|-----|------|-------|------------|
| Mon | Build Apex→Atlas bridge: schema mapping, dedup logic, sync script | Kit (Atlas agent) + Anthony | `apex-atlas-bridge.js` script |
| Mon | **Build automated pre-approval form on `borrow.usdvcapital.com`** | Kit/Anthony | "Get Pre-Approved in 3 Minutes" form live |
| Mon | **Build AI underwriting triage**: Apex scores deals from form → Tier 1/2/3 routing | Kit | Auto-triage scoring deal submissions |
| Tue | Test bridge with 50 leads (ICP 2, score > 70) | Anthony + Chuck | 50 contacts synced, <2% duplicates |
| Tue | **Launch `markets.usdvcapital.com` (Day 1 of 3-day sprint)** | Anthony/Kit | DNS configured, infrastructure ready |
| Wed | Sync top 1,000 ICP 2 (Portfolio Builder) leads from Apex → Atlas | Automated | 1,000 contacts in Atlas with ICP tag |
| Wed | Draft "Good Leverage" email sequence (5 emails, lending vertical) | Flash (Atlas agent) → Todd reviews | Sequence approved in Atlas |
| Wed | **`markets.usdvcapital.com` Day 2** — content population, StoryBrand conversion pages | Anthony | Pages going live with pre-approval CTA |
| Thu | Set up Retell AI account, configure inbound call flow | Kit | Retell AI answering USDV inbound number |
| Thu | **`markets.usdvcapital.com` Day 3** — QA + submit to Google Search Console | Anthony | Site live, submitted for indexing |
| Fri | Review + approve email sequence. Launch to first 200 contacts. | Todd (15 min) | First emails sent |

**Week 1 Gate**: Bridge operational. Pre-approval form live. `markets.usdvcapital.com` deployed. 50+ test contacts synced. First emails sent.

### Week 2: Activate LinkedIn + Expand Email + SEO Internal Linking

| Day | Task | Owner | Deliverable |
|-----|------|-------|------------|
| Mon | Launch LinkedIn connections: 40/day to top Apex leads (ICP 2 first) | Atlas (Maven agent) via Unipile | 40 connections/day running |
| Mon | All email sequence CTAs point to pre-approval form (NOT "book a call") | Kit/Anthony | CTAs verified |
| Tue | Expand email sequence to remaining 800 of top 1,000 leads | Atlas automated | 1,000 leads in email sequence |
| Tue | **Begin internal linking**: all LinkedIn articles, blog posts, YouTube descriptions link to relevant `markets.usdvcapital.com` pages | Anthony/Flash | Internal linking active |
| Wed | Draft LinkedIn connection note templates (3 variants by ICP) | Flash → Todd reviews | Templates approved |
| Wed | Configure Retell AI for **incomplete application follow-up** (not cold outbound) | Kit | Script configured: calls leads with partial applications |
| Thu | Test Retell AI: call 10 leads with incomplete applications | Todd listens to recordings | Voice agent gathering missing info correctly |
| Thu | Monitor `markets.usdvcapital.com` Google Search Console: pages indexed, crawl errors | Anthony | Indexing health check |
| Fri | Weekly review: open rates, connection acceptance rates, applications submitted, any replies | Todd + Anthony (30 min) | Adjust messaging if needed |

**Week 2 Gate**: 200+ LinkedIn connections sent. Email open rate >25%. ≥5 pre-approval applications submitted. `markets.usdvcapital.com` indexing.

### Week 3: First Qualified Calls + Expand to ICP 1

| Day | Task | Owner | Deliverable |
|-----|------|-------|------------|
| Mon | Sync next 1,000 leads: ICP 1 (Flippers), score > 60 | Automated bridge | 2,000 total leads in Atlas |
| Mon | Launch "Speed Guarantee" email sequence for ICP 1 | Flash drafts → Todd reviews | Flipper sequence live |
| Tue | Retell AI: begin outbound calls to **incomplete applications only** | Automated | 20-30 calls/day to partial applicants |
| Wed | First booked calls from automated pipeline land on Todd/Evan calendars (Tier 1 deals only) | Todd + Evan | Take calls with deal briefs prepared by Sage |
| Thu | Draft ambassador recruitment email | Flash → Todd reviews | Ready to send |
| Thu | Review pre-approval form conversion: how many submitting? Where dropping off? | Anthony | Form optimization |
| Fri | Weekly review: applications submitted, calls booked, call quality, pipeline additions | Todd + Anthony (30 min) | Iterate |

**Week 3 Gate**: ≥15 pre-approval applications. ≥5 booked qualified calls (Tier 1 only). Retell AI completing 80%+ of incomplete apps.

### Week 4: Measure the Loop + Ambassador Launch

| Day | Task | Owner | Deliverable |
|-----|------|-------|------------|
| Mon | Launch ambassador recruitment sequence to relevant contacts | Atlas automated | 200 ambassador invitations sent |
| Tue | Sync ICP 3 (Builders) top 500 leads | Automated bridge | 2,500 total leads in Atlas |
| Tue | Launch "Builder's Partner" email sequence for ICP 3 | Flash drafts → Todd reviews | Builder sequence live |
| Wed | Mid-week pipeline review: how many deals from automated sources? | Todd + Evan (15 min) | Pipeline count |
| Thu | Compile Phase 1 metrics report | Anthony + Chuck | Full metrics report |
| Fri | Phase 1 review: GO/NO-GO for Phase 2 | Todd | Decision |

**Phase 1 Gate (MUST PASS to proceed)**:
- [ ] ≥10 booked qualified calls from automated outreach
- [ ] ≥2 loan applications submitted from automated leads
- [ ] Email open rate >20% across sequences
- [ ] LinkedIn connection acceptance rate >15%
- [ ] Retell AI successfully qualifying leads (>80% accuracy)
- [ ] Zero compliance issues
- [ ] Bridge sync >95% success rate, <2% duplicate creation

---

## Phase 2: Prove the Loop (Weeks 5-8) — ~$2-3K/month Spend

*Only proceed if Phase 1 gates pass. If not, diagnose and fix before scaling.*

### Week 5: Record Lending Webinar + Scale Outreach

| Task | Owner | Cost |
|------|-------|------|
| Record Webinar A: "How Smart Investors Fund Deals in 2026" (45 min, **lending-only focus** — Todd + Evan) | Todd + Evan (2 hrs) | $0 |
| Set up eWebinar account, upload recording, configure schedule (Tue 12pm, Thu 7pm, Sat 10am EST) | Anthony | $199/mo |
| Scale LinkedIn to **50/day max** (increase from 40; capped at 50 for account safety) | Atlas automated | $0 |
| Scale email to next 2,000 leads (total 4,500 in sequences) | Atlas automated | $0 |
| Begin content engine: Todd records 30-min market update | Todd (30 min) | $0 |
| Set up Opus Clip, process first video into 8-12 clips | Anthony | $15/mo |
| **Webinar CTA**: "Get Pre-Approved in 3 Minutes" (link to automated form, NOT "book a call") | Anthony | $0 |

### Week 6: Webinar Live + Content Distribution + SEO Monitoring

| Task | Owner | Cost |
|------|-------|------|
| Webinar A goes live on autopilot schedule | eWebinar automated | — |
| Add webinar CTA to all email sequences (Email #5 in each) → link to pre-approval form | Atlas/Flash | $0 |
| Distribute first batch of video clips: YouTube, LinkedIn, Instagram | Anthony | $0 |
| Start "Good Leverage Live" weekly stream (YouTube + LinkedIn via StreamYard) | Todd hosts (1 hr/week) | $25/mo |
| Launch HeyGen personalized video to top 50 applicants who started but didn't finish | Flash generates, Anthony reviews | $29/mo |
| Retell AI: expand to 50 calls/day for **incomplete application follow-up** + warm lead nudge | Automated | ~$200-500/mo usage |
| **SEO check**: `markets.usdvcapital.com` — how many pages indexed? First organic impressions? | Anthony | Report |

### Week 7: Ambassador Program Scale + Lending Pipeline Focus

| Task | Owner | Cost |
|------|-------|------|
| Review ambassador sign-ups from Week 4 launch. Onboard active ones. | Andre/Anthony | $0 |
| Train active ambassadors: provide them with "Get Pre-Approved" link (NOT "book a call") | Anthony | $0 |
| **Host first Monthly Ambassador Briefing** (30 min, Todd/Evan: "What we're funding, what a good referral looks like") | Todd (30 min) | $0 |
| Launch ambassador content kit: social media posts, email templates they can share | Flash → Anthony distributes | $0 |
| Identify funded borrowers with 3+ deals for **backend CRB upsell** (no marketing spend — just 1:1 email from Todd) | Atlas/Sage | $0 |
| Optimize pre-approval form based on Week 3-6 data: where are applicants dropping off? | Kit/Anthony | Form improvements |

### Week 8: Phase 2 Metrics + Scale Decision

| Task | Owner | Deliverable |
|------|-------|------------|
| Compile Phase 2 metrics report | Anthony + Chuck | Full report |
| Calculate: cost per application, cost per qualified call, cost per funded loan | Anthony | Unit economics |
| Review: which ICP/channel/offer is converting best? | Todd + Anthony | Channel ranking |
| **SEO report**: `markets.usdvcapital.com` impressions, clicks, top-performing pages | Anthony | SEO baseline |
| Decision: scale to Phase 3 or iterate? | Todd | GO/NO-GO |
| Decision: hire first loan officer? (if call capacity is the bottleneck) | Todd | Hire or not |

**Phase 2 Gate (MUST PASS to proceed)**:
- [ ] ≥3 funded loans sourced from automated pipeline
- [ ] ≥$30K in lending revenue from new channels
- [ ] ≥30 pre-approval applications/month from automated sources
- [ ] Webinar generating ≥20 registrations/week (lending focus)
- [ ] Content engine producing ≥15 pieces/week
- [ ] ≥3 active ambassadors with referred leads
- [ ] `markets.usdvcapital.com` ≥500 pages indexed
- [ ] Clear data on best-performing ICP + channel + offer
- [ ] Unit economics: cost per funded loan <$3,000

---

## Phase 3: Scale Lending (Weeks 9-12) — ~$7-12K/month Spend

*Only proceed if Phase 2 gates pass. All spend remains on lending channels.*

### Paid Advertising + Direct Mail Launch (Lending Only)

| Channel | Budget | Target | Expected |
|---------|--------|--------|----------|
| Google Ads (lending, Tier 1+2 markets) | $3-5K/mo | "hard money lender [city]", "DSCR loan [state]" searchers | 15-30 qualified pre-approval applications/month |
| Meta Ads (retargeting + lookalike) | $2-3K/mo | Website visitors, email list lookalikes, markets.usdvcapital.com visitors | Pre-approval applications at $20-50 each |
| LinkedIn Ads (investors + builders) | $1.5-2.5K/mo | ICP 1+2+3 in Tier 1 markets | Connections + pre-approval applications |
| **DataTree Direct Mail** | **$1K/mo** | **Top 500 ICP 2 (Portfolio Builders) in Tier 1 markets** — postcard with QR code → pre-approval form | **5-10 pre-approval applications/month** (reaches offline borrowers email can't) |

*Note: NO CRB or Capital Raising ad spend in first 90 days. All budget goes to lending. DataTree targets established portfolio builders who are least responsive to digital outreach.*

### Scaling Proven Channels

| Task | Owner |
|------|-------|
| Scale email sequences to full 35K Apex database (phased batches of 5K) | Atlas automated |
| Scale LinkedIn to **50/day max** (capped for account safety — make up volume with email) | Atlas automated |
| Scale Retell AI to 100 calls/day for incomplete application follow-up | Automated |
| Launch HeyGen video at scale (50-100/day to hot leads who viewed pre-approval page) | Flash + Anthony |
| Launch SMS follow-up for warm leads (Salesmsg, $25/mo) | Atlas + Kit |
| Expand ambassador recruitment (goal: 20 active partners, all driving to pre-approval form) | Andre/Anthony |
| **DataTree direct mail**: Top 500 ICP 2 leads in Tier 1 markets. Postcard with QR code → pre-approval form. $1K/mo. | Anthony + Chuck |
| **SEO scale**: Expand `markets.usdvcapital.com` content — add state-level pages, loan product pages, market comparison tools | Flash + Anthony |

### Loan Officer Decision

If by Week 9 the bottleneck is clearly call capacity (≥150 qualified leads/month but only 120 call slots):

**Option A: Hire Loan Officer**
- Cost: $120K/yr base + 1% commission (~$4K/loan on $400K)
- Capacity: +60 calls/month
- Break-even: 2 funded loans/month covers salary
- Upside: 180 calls/month → 22 loans/month → $220K revenue

**Option B: AI-Assisted Loan Officer (Cheaper)**
- Hire a more junior person ($60-80K/yr) who handles intake, document collection, and standard follow-up
- Todd/Evan only join for underwriting discussion and closing
- Retell AI qualifies → junior handles intake → Todd/Evan close
- Effectively triples call capacity at half the cost

**Option C: Ambassador Scale (No Hire)**
- 20 active ambassadors × 2 referrals/month = 40 additional deals
- Ambassadors earn 25% of commission (37.5 bps on GUC/Bridge/F&F)
- Pre-qualified leads (ambassador has relationship) → higher close rate
- No salary cost. Commission only on funded deals.

**Phase 3 Gate**:
- [ ] ≥10 funded loans/month from automated pipeline
- [ ] ≥$100K/month in lending revenue from new channels
- [ ] ≥50 pre-approval applications/month from all automated sources
- [ ] Paid ads generating positive ROI (cost per funded loan < revenue per loan)
- [ ] `markets.usdvcapital.com` ≥2,000 pages indexed, measurable organic traffic
- [ ] Decision made on LO hire vs. ambassador scale
- [ ] Pipeline supports next 90 days of growth
- [ ] **Ready to expand to CRB + Capital Raising in Month 4+**

---

## Weekly Operating Cadence (Steady State)

### Todd's Week

| Day | Time | Activity | Duration |
|-----|------|----------|----------|
| Monday | 8:00 AM | Review weekend metrics in Atlas Telegram report | 15 min |
| Monday | 8:15 AM | Approve pending email drafts in Atlas dashboard | 15 min |
| Monday | 9:00 AM | Take 2-3 booked qualified calls | 1.5 hrs |
| Tuesday | 10:00 AM | Record weekly market update video (30-60 min) | 1 hr |
| Tuesday | 2:00 PM | Take 2-3 booked qualified calls | 1.5 hrs |
| Wednesday | 12:00 PM | Take 2-3 booked qualified calls | 1.5 hrs |
| Wednesday | 7:00 PM | "Good Leverage Live" weekly stream | 1 hr |
| 1st Wed/mo | 12:00 PM | **Monthly Ambassador Briefing** (30 min: what we're funding, ideal referral profiles) | 30 min |
| Thursday | 9:00 AM | CRB coaching call (when cohort active) | 1 hr |
| Thursday | 2:00 PM | Take 2-3 booked qualified calls | 1.5 hrs |
| Friday | 8:00 AM | Weekly performance review with Anthony | 30 min |
| Friday | 9:00 AM | Take 2-3 booked qualified calls | 1.5 hrs |
| **Total** | | | **~11 hrs/week** |

Of that: ~7.5 hrs on calls (15 calls/week × 30 min avg), ~3.5 hrs on content/management.

### Evan's Week

| Day | Time | Activity | Duration |
|-----|------|----------|----------|
| Mon-Fri | 9 AM-5 PM | Take booked qualified calls (3-4/day) | ~2 hrs/day |
| Mon-Fri | Ongoing | Review applications, underwriting, deal structuring | ~4 hrs/day |
| Friday | 3:00 PM | Pipeline review with Todd | 30 min |
| **Total** | | | **~30 hrs/week** |

### Anthony's Week

| Day | Time | Activity | Duration |
|-----|------|----------|----------|
| Monday | 8:00 AM | Check Atlas automation health (sequences, LinkedIn, enrichment) | 30 min |
| Monday | 9:00 AM | Process Todd's weekly video through Opus Clip | 1 hr |
| Mon-Wed | Ongoing | Distribute content (LinkedIn, YouTube, Instagram, email) | 1 hr/day |
| Tuesday | 2:00 PM | Review ad performance (Phase 3+) | 30 min |
| Wednesday | 10:00 AM | Review email sequence metrics, update messaging if needed | 1 hr |
| Thursday | 10:00 AM | Ambassador pipeline review, onboard new partners | 1 hr |
| Friday | 8:00 AM | Compile weekly metrics for Todd | 1 hr |
| Friday | 8:30 AM | Weekly review with Todd | 30 min |
| **Total** | | | **~10 hrs/week** |

### Chuck's Week (Philippines)

| Day | Time | Activity | Duration |
|-----|------|----------|----------|
| Daily | 8:00 AM PHT | Data cleanup: review new Apex→Atlas syncs, fix duplicates | 1 hr |
| Daily | 9:00 AM PHT | Process ambassador referrals, update CRM | 1 hr |
| Daily | 10:00 AM PHT | Document collection follow-up for active loans | 2 hrs |
| Wed | 2:00 PM PHT | Compile mid-week pipeline summary | 1 hr |
| **Total** | | | **~20 hrs/week** |

### Atlas Agents (Automated, 24/7)

| Agent | Daily Tasks |
|-------|-----------|
| Atlas | Route leads, morning/evening Telegram reports, manage campaign logic |
| Maven | Execute LinkedIn connections (40-50/day max), manage DM sequences |
| Flash | Generate email drafts, LinkedIn messages, social post copy |
| Scout | Pull market data for personalized content, competitive monitoring |
| Kit | Monitor system health, handle automation scripts, fix issues |
| Sage | Generate weekly analytics summary, investor report drafts |

---

## KPI Dashboard (4 Buckets)

### System Health (Check Daily)
| Metric | Target | Alert If |
|--------|--------|----------|
| Apex→Atlas sync success rate | >95% | <90% |
| Duplicate creation rate | <2% | >5% |
| Email deliverability | >95% | <90% |
| LinkedIn daily connection limit | 40-50 max | Account warning |
| Retell AI call completion rate | >90% | <80% |
| Atlas cron job health | All green | Any failed |

### Funnel Performance (Review Weekly)
| Metric | Phase 1 Target | Phase 2 Target | Phase 3 Target |
|--------|---------------|---------------|---------------|
| Automated touches/week | 1,000 | 3,000 | 10,000 |
| Email open rate | >20% | >25% | >25% |
| Email reply rate | >2% | >3% | >3% |
| LinkedIn acceptance rate | >15% | >20% | >20% |
| **Pre-approval applications/month** | **5** | **30** | **50** |
| **Application completion rate** | **>60%** | **>70%** | **>75%** |
| Booked qualified calls/week (Tier 1 only) | 2 | 6 | 12 |
| Funded loans/month (automated) | 0 | 3 | 10 |
| Webinar registrations/week (lending) | — | 20 | 50 |
| Webinar attendance rate | — | >35% | >40% |
| Ambassador sign-ups/month | 5 | 10 | 20 |
| **SEO: pages indexed (markets.usdvcapital.com)** | **100+** | **500+** | **2,000+** |
| **SEO: organic impressions/month** | **—** | **1,000** | **5,000** |
| **SEO: organic applications/month** | **—** | **1** | **5** |

### Economics (Review Monthly)
| Metric | Target |
|--------|--------|
| Cost per touch | <$0.10 |
| Cost per pre-approval application | <$100 |
| Cost per qualified call (Tier 1 deal) | <$200 |
| Cost per funded loan | <$3,000 |
| Revenue per funded loan | $9,844-$13,844 |
| **Pre-approval to funded loan conversion rate** | **>5%** |
| **Qualified call to funded loan conversion rate** | **>15%** |
| Payback period on marketing spend | <30 days |
| Ambassador cost per referral | 37.5 bps (paid on funded only) |
| **SEO cost per organic lead** | **$0** (infrastructure cost only) |

### Compliance & Trust (Review Monthly)
| Metric | Target | Alert If |
|--------|--------|----------|
| Email unsubscribe rate | <1% | >2% |
| Email spam complaint rate | <0.1% | >0.3% |
| LinkedIn account warnings | 0 | Any |
| Voice AI opt-out rate | <5% | >10% |
| TCPA consent coverage | 100% of outbound | Any gap |
| CAN-SPAM compliance | 100% | Any violation |

---

## Budget Phasing

| Month | Tools | Lending Ads | Direct Mail | Total | Expected Revenue | Notes |
|-------|-------|------------|-------------|-------|-----------------|-------|
| Month 1 (March) | $0 | $0 | $0 | **$0** | $5MM closings → ~$100K | Pre-approval form + bridge + SEO launch |
| Month 2 (April) | ~$500 | $0 | $0 | **~$500** | First automated loans | Prove the loop, ambassador launch |
| Month 3 (May) | ~$500 | $3-5K | $1K | **~$4.5-6.5K** | $100K+ lending revenue | Paid ads + DataTree mailers (lending only) |
| Month 4+ (June) | ~$1K | $7-12K | $1K | **~$9-14K** | $150K+ lending revenue | **Begin CRB marketing if gates pass** |

Break-even: 1 funded loan/month covers all tool + ad costs. Zero CRB/Capital Raising ad spend until Month 4+.

---

*See Document 3 (Technical Implementation Spec) for Apex↔Atlas bridge architecture, automated pre-approval form spec, SEO conversion architecture, and script specifications.*
