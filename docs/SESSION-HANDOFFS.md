# Session Handoffs

Full handoff summaries from each build session. Newest first. These are designed to be pasted into a new Claude Code conversation to resume work seamlessly.

---

## Session Handoff — 2026-03-18 (Session 10)

### What Was Completed This Session

**Platform Favicons (PRs #28, #29, #30)**
- Unique Inspire favicon: white "I" on dark blue background for operations routes
- USDV shield favicon for borrower-facing routes
- Fixed middleware blocking dynamic `/icon-*` routes (2 iterations — `pathStartsWith` required `/` after prefix, switched to plain `startsWith`)

**VPS2 Production Migration (PR #31)**
- Dropped Vercel as production deployment — Inspire depends on OpenClaw (persistent process on VPS2 localhost), which Vercel serverless can't reach
- Created `/api/admin/deploy` webhook endpoint with GitHub HMAC signature validation
- Created `deploy.sh` script (git pull → npm ci → build → pm2 restart → health check)
- Set up GitHub webhook to auto-deploy on merge to main
- Hardened nginx: security headers, 50MB body limit, static caching, proxy timeouts
- Rerouted Cloudflare tunnel through nginx (port 80) instead of direct to app (port 3001)
- DNS cutover: deleted Vercel A records (76.76.21.21), created Cloudflare tunnel CNAMEs for inspire/borrow/upload subdomains
- Vercel kept for PR preview deploys only

**Login Improvements (PR #32)**
- Show/hide password toggle on login form
- Forgot password flow: sends HMAC-signed reset link via Resend (30min expiry)
- Reset password page via `?reset=` URL param
- No schema changes — tokens signed with ENCRYPTION_KEY

### Key Technical Details
- **Deploy flow**: merge to main → GitHub webhook POSTs to `/api/admin/deploy` → validates HMAC → spawns detached `deploy.sh` → git pull + build + pm2 restart
- **Deploy webhook secret**: stored in `.env.local` as `DEPLOY_WEBHOOK_SECRET`, GitHub webhook ID: 601465968
- **Favicon dynamic routes**: Next.js generates paths like `/icon-1atot2` — these must be in the middleware's always-allow list
- **Tunnel through nginx**: `/etc/cloudflared/config.yml` points to port 80 (nginx) not 3001 (app), so nginx security headers apply
- **Password reset tokens**: `base64url(userId:expiresMs:hmacSignature)` — no DB storage, validated via HMAC with ENCRYPTION_KEY
- **Production traffic flow**: Browser → HTTPS → Cloudflare Edge → QUIC tunnel → cloudflared on VPS2 → nginx:80 → Next.js:3001

### Current State
- Branch: `handoff/session-10` (this handoff)
- All 5 PRs (#28-#32) merged to main
- Build: passing, deployed to VPS2 production
- `inspire.usdvcapital.com` and `borrow.usdvcapital.com` served from VPS2 via Cloudflare tunnel
- OpenClaw running on VPS2 Docker (ports 3000 gateway, 46180 web UI)
- PM2 process `inspire` running on port 3001
- GitHub webhook auto-deploy is ACTIVE

### What Might Come Next
- Remove custom domains from Vercel project settings (cleanup, low priority)
- Test webhook auto-deploy end-to-end (merge a PR, verify VPS2 auto-deploys)
- Test Quick App on production across all 5 loan types
- Email with application access link after pre-approval
- Switch to CRS production credentials
- Quote Generation & Term Sheets (Phase 4)
- Set up Atlas and Apex on VPS1 with GitHub + webhook deploy (prompts provided to Todd)

### Files Changed
- `src/app/(operations)/icon.tsx` — Inspire favicon (new)
- `src/app/(public)/icon.tsx` — USDV favicon (new)
- `src/app/api/admin/deploy/route.ts` — Webhook deploy endpoint (new)
- `src/app/api/admin/forgot-password/route.ts` — Password reset email (new)
- `src/app/api/admin/reset-password/route.ts` — Password reset handler (new)
- `src/app/(operations)/login/page.tsx` — Show password, forgot/reset password UI
- `src/middleware.ts` — Allow `/icon-*` routes, plain startsWith for always-allow
- `deploy.sh` — VPS2 deploy script (new)
- `docs/DEVELOPMENT-LOG.md` — Session 10 entry
- `docs/SESSION-HANDOFFS.md` — This handoff
- `/etc/nginx/sites-available/inspire` — Hardened nginx config (not in git)
- `/etc/cloudflared/config.yml` — Tunnel through nginx (not in git)
- `.env.local` — Added DEPLOY_WEBHOOK_SECRET (not in git)

---

## Session Handoff — 2026-03-18 (Session 9, continued)

### What Was Completed This Session (Part 2)

**Quick App Redesign (PR #25)**
- Expanded from 7 fixed steps to 7-9 conditional steps based on loan type
  - Fix & Flip / Ground-Up: contact → loan type → state → value+financing → construction budget → ARV → experience → credit score → timeline (9 steps)
  - Bridge: same but skips construction budget (8 steps)
  - DSCR Rental: same but replaces budget/ARV with monthly rent + insurance + HOA (8 steps)
  - Not Sure: skips all product-specific steps (7 steps)
- Combined property value + financing into single step
- Credit score range now a required step (card select with ranges)
- Light scoring on submit (`scoreQuickApp`) — max 80 pts from loan amount, LTV, credit, experience
- Decision thresholds: >=50 pre_qualified, 25-49 needs_review, <25 outside_programs

**Pre-Approval Step (PR #25)**
- Post-submission form collects SSN (encrypted at rest), DOB, home address
- Rescores and shows instant decision: Pre-Approved (green) / In Review (amber) / Not Approved (red)
- If approved → "Continue to Full Application" CTA
- If in review → "We'll contact you within 24 hours" + can still start full app
- SSN formatted as XXX-XX-XXXX, encrypted via `encrypt()` before DB storage

**PreQual Tier Removed (PR #25)**
- Deleted `/prequal` page and `/prequal/thank-you` page
- Deleted `/api/preapproval/` borrower API routes (start, PATCH, submit)
- Kept admin-facing prequal routes for viewing existing applications in dashboard
- Updated middleware to remove `/prequal` from borrower whitelist
- All nav links: `/prequal` → `/apply` or `/application`

**CTA Language Changes (PR #25)**
- All borrower-facing "Get Pre-Approved" → "Get Pre-Qualified"
- Hero section, Loan Calculator, Loan Products buttons updated
- Quick App header: "Pre-Qualification in 3 Minutes"
- "Pre-Approved" reserved for after full application review

**Full App Prefill Updated (PR #25)**
- Quick App → Full App prefill now maps: ARV, construction budget, credit score range, experience level, SSN (encrypted), DOB, guarantor home address
- No more PreQual intermediary — Quick App goes directly to Full App

### Key Technical Details
- Quick App steps are dynamic: `getStepsForLoanType(loanType)` returns array of step IDs, `stepIndex` maps to the correct step content
- `scoreQuickApp()` in `src/lib/scoring.ts` — lighter version (4 factors, max 80 pts) vs full `scoreApplication()` (6 factors, max 115 pts)
- SSN encrypted via `encrypt()` from `src/lib/encryption.ts` — same module used for full app SSNs
- New DB columns on quick_applications: `arv`, `constructionBudget`, `estimatedInsurance`, `monthlyHoa`, `ssn`, `dob`, `guarantorAddress`, `guarantorCity`, `guarantorState`, `guarantorZip`, `preApprovalDecision`
- PreQual admin routes (`/api/admin/preapproval/`) still exist for viewing historical prequal applications
- `preapprovalApplications` table kept in schema for historical data

### Current State
- **Branch:** `main` (up to date)
- **PRs merged this session:** #23 (extraction + dashboard), #24 (branded PDFs), #25 (Quick App redesign + PreQual removal)
- **Application flow:** Quick App (7-9 steps) → Pre-Approval (SSN/DOB/address) → Full Application
- **CRS sandbox:** Active and working
- **Vercel:** Production deployed from merged PRs
- **Admin login (localhost):** todd@usdvcapital.com / inspire2026

### What Might Come Next
- Test the new Quick App flow on production across all 5 loan types
- Switch to CRS production credentials
- Credit report PDFs from production CRS (sandbox doesn't generate custom PDFs)
- Quote Generation & Term Sheets (Phase 4)
- Email with application access link after pre-approval (mentioned but not yet implemented)
- Batch ordering: order all background checks for a deal with one click
- Full App question review/refinement per loan type

### Files Changed (Session 9 Part 2)

**New files:**
- `src/app/api/quick-apply/[id]/pre-approve/route.ts` — Pre-approval endpoint (encrypts SSN, rescores)

**Deleted files:**
- `src/app/(public)/prequal/page.tsx` — PreQual wizard
- `src/app/(public)/prequal/thank-you/page.tsx` — PreQual thank-you
- `src/app/api/preapproval/route.ts` — PreQual list API
- `src/app/api/preapproval/start/route.ts` — PreQual start API
- `src/app/api/preapproval/[id]/route.ts` — PreQual PATCH API
- `src/app/api/preapproval/[id]/submit/route.ts` — PreQual submit API

**Modified files:**
- `src/app/(public)/apply/page.tsx` — Complete rewrite: conditional steps, pre-approval section
- `src/app/api/quick-apply/route.ts` — New fields, light scoring
- `src/lib/db/schema.ts` — New columns: arv, constructionBudget, ssn, dob, guarantor address fields, preApprovalDecision
- `src/lib/scoring.ts` — Added `scoreQuickApp()` function
- `src/middleware.ts` — Removed /prequal from borrower whitelist
- `src/app/(public)/page.tsx` — PreQual link → Full Application link
- `src/app/(public)/my-applications/page.tsx` — PreQual link → Full Application link
- `src/app/(public)/schedule-call/page.tsx` — PreQual link → /apply
- `src/app/api/full-application/prefill/route.ts` — Maps new Quick App fields (ARV, budget, credit, SSN, DOB, address)
- `src/components/borrow/HeroSection.tsx` — "Pre-Approved" → "Pre-Qualified"
- `src/components/borrow/LoanCalculator.tsx` — "Pre-Approved" → "Pre-Qualified"
- `src/components/borrow/LoanProducts.tsx` — "Pre-Approved" → "Pre-Qualified"

---

## Session Handoff — 2026-03-18 (Session 9)

### What Was Completed This Session

**CRS Report Data Extraction & Dashboard Cards (PR #23)**
- Built 10 product-specific data extractors (`src/lib/crs-extractors.ts`) that pull structured fields from raw CRS JSON: credit scores, tradeline counts, hit counts, match scores, filing details, lien amounts
- Added `creditScores` and `backgroundFlags` JSONB columns to `deals` table — auto-populated on each CRS order
- Middle credit score auto-calculated (the qualifying score investors use)
- CreditScoreSummary component: 3-bureau gauge layout, qualifying score highlighted with ring + "Qualifying" badge, color-coded (green 740+, blue 670+, amber 580+, red <580), detail breakdown
- BackgroundCheckSummary component: checklist-style card with clear/warn/flag icons, OFAC flagged as "Critical" when matches found
- VendorReportViewer overhauled: formatted report cards per product type replacing raw JSON dump, "Show Raw JSON" toggle for power users, product-specific icons, PDF badge
- PitchPoint PDFs extracted from embedded base64 in JSON responses and stored in Drive
- Credit report PDF endpoint wired up (sandbox doesn't serve custom PDFs — will work in production)
- Drive links now open directly to files instead of returning API JSON
- New `GET /api/admin/pipeline/[id]` endpoint for deal data (supports both DEAL-xxx and USDV-FA-xxx)
- Vendor reports API resolves app IDs → deal IDs automatically
- Support for single-bureau credit pulls (equifax_credit, experian_credit, transunion_credit)

**CRS-Branded PDF Reports (PR #24)**
- Added `@react-pdf/renderer` for server-side PDF generation
- All 6 background check products generate branded PDFs automatically during CRS order flow
- Criminal & Eviction: CRS logo, info grid (File #, Applicant, Address, Date Ordered), section headers, green checkmark for clear results, CRS disclaimers — matches native CRS report format
- OFAC, Global Watchlist, Bankruptcy: CRS logo + "Powered by LexisNexis" branding
- Liens & Judgments: "RiskView™ Liens and Judgments Report" + LexisNexis branding with data tables
- PDFs auto-uploaded to Google Drive `03_Third_Party_Reports` alongside JSON backups
- Real CRS logo PNG (`public/assets/crs-logo.png`) cached as base64 at runtime

**CRS Sandbox Re-enabled**
- CRS sandbox account re-enabled (was disabled since Session 8)
- All 10 products verified working against sandbox
- Full end-to-end test: CRS API → extraction → PDF generation → Drive upload → DB persistence

### Key Technical Details
- Credit scores per bureau: Equifax stores score as `data.data.models[0].score` (number), Experian as `data.riskModel[0].score` (zero-padded string), TransUnion as `data.addOnProducts[].scoreModel.score.results` (string with sign prefix)
- Middle score logic: sort 3 scores ascending, take index [1]. With 2 scores, take the lower. With 1, use it.
- `@react-pdf/renderer` uses `renderToBuffer()` server-side — no browser/DOM needed, Vercel-compatible (~2MB bundle)
- CRS logo loaded via `fs.readFileSync(path.join(process.cwd(), 'public/assets/crs-logo.png'))` and cached as base64 data URI
- PitchPoint responses contain base64-encoded PDFs in `data.attachments.attachment[].document` where `contentType === "application/pdf"`
- The `vendorReports.metadata` field now stores full extracted data (scores, hit counts, record details) instead of just success/fail flags
- `deals.creditScores` shape: `{ equifax: 679, experian: 644, transunion: 543, middle: 644, equifaxDetails: {...}, pulledAt: "..." }`
- `deals.backgroundFlags` shape: `{ criminal: { hitCount: 0, clear: true, pulledAt }, ofac: { matchCount: 1, clear: false, pulledAt }, ... }`

### Current State
- **Branch:** `main` (up to date after PRs #23 merged)
- **PR pending:** #24 (branded PDF reports)
- **CRS sandbox:** Active and working
- **Build:** Vercel production deployed from PR #23
- **All 10 test borrowers** have vendor reports, extracted data, and Drive files
- **Admin login (localhost):** todd@usdvcapital.com / inspire2026

### What Might Come Next
- Switch to CRS production credentials
- Credit report PDFs from production CRS (sandbox doesn't generate custom PDFs)
- Quote Generation & Term Sheets (Phase 4)
- Credit score display on pipeline cards / deal list for quick triage
- Batch ordering: order all background checks for a deal with one click
- Xactus 360 integration (second credit vendor)

### Files Changed (Session 9)

**New files:**
- `src/lib/crs-extractors.ts` — 10 product-specific data extractors + middle score calculator
- `src/lib/pdf/brand.ts` — USDV brand constants for PDFs
- `src/lib/pdf/components.tsx` — USDV shared PDF components
- `src/lib/pdf/crs-components.tsx` — CRS-branded shared PDF components (logo, header, info grid, disclaimers)
- `src/lib/pdf/generate.ts` — Master PDF generation entry point
- `src/lib/pdf/reports/criminal.tsx` — Criminal report template (CRS branded)
- `src/lib/pdf/reports/eviction.tsx` — Eviction report template (CRS branded)
- `src/lib/pdf/reports/ofac.tsx` — OFAC screening template (CRS/LexisNexis branded)
- `src/lib/pdf/reports/watchlist.tsx` — Global Watchlist template (CRS/LexisNexis branded)
- `src/lib/pdf/reports/bankruptcy.tsx` — Bankruptcy search template (CRS/LexisNexis branded)
- `src/lib/pdf/reports/lien-judgment.tsx` — Liens & Judgments template (CRS/LexisNexis branded)
- `src/components/operations/credit-score-summary.tsx` — Credit score gauge component
- `src/components/operations/background-check-summary.tsx` — Background check status grid
- `src/app/api/admin/pipeline/[id]/route.ts` — Single deal fetch endpoint
- `public/assets/crs-logo.png` — CRS Credit Reporting Services logo

**Modified files:**
- `src/lib/db/schema.ts` — Added creditScores + backgroundFlags columns to deals
- `src/app/api/admin/vendor-orders/crs/route.ts` — Extractors, PDF generation, Deal field updates, single-bureau products
- `src/app/api/admin/vendor-reports/route.ts` — App ID → Deal ID resolution, Drive URL join
- `src/app/api/admin/documents/[id]/route.ts` — Browser redirect to Drive URL
- `src/components/operations/vendor-report-viewer.tsx` — Formatted report cards, Drive URL links
- `src/components/operations/loan-detail-page.tsx` — Credit/background summary cards, deal data fetch
- `package.json` — Added @react-pdf/renderer

---

## Session Handoff — 2026-03-18 (Session 8)

### What Was Completed This Session

**CRS Full Product Suite (PR #19)**
- Expanded CRS integration from 5 to 14 products: global watchlist, bankruptcy search/report, lien/judgment report, PitchPoint BLJ/foreclosure/property, motor vehicle
- Fixed Experian and TransUnion PDF download paths per Postman collection
- All 13 enabled products verified against CRS sandbox with correct per-bureau test data
- Created sandbox test data reference doc (`docs/vendors/crs-credit/SANDBOX-TEST-DATA.md`)

**Checklist Redesign & Inline Upload (PR #20)**
- Split Documents tab into "Borrower Documents" and "3rd Party Reports" sub-tabs
- Added inline upload button next to every checklist item (borrower + internal panels)
- 7 new internal checklist items with CRS one-click order buttons
- CRS order results now persist to `vendorReports` table with full response JSON and metadata
- CRS report JSON auto-uploaded to Google Drive `03_Third_Party_Reports` folder
- New `VendorReportViewer` component with expandable JSON and metadata summaries
- Checklist items auto-update to "received" on successful CRS order

**Auto-Resolve Property Address (PR #21)**
- PitchPoint Property Report auto-resolves address from application data

**Test Data**
- Seeded 10 full applications with encrypted SSNs linked to pipeline deals
- Each maps to a specific CRS sandbox test identity

### Key Technical Details
- Each CRS sandbox bureau requires its own test person (Equifax: ABBXAQH ZELUWH/666001613, Experian: ANDERSON LAURIE/666455730, TransUnion: ZELNINO WINTER/666125812) — using wrong person per bureau causes errors
- CRS sandbox account auto-disables after burst of API calls (~34 requests triggered lockout) — CRS returns CRS114 "Account Disabled" for ALL login attempts including wrong passwords
- `vendorReports` table stores: dealId, checklistItemId, reportType, responsePayload (full JSON), metadata (extracted scores/counts), requestedBy, status, timestamps
- Property address resolution: tries full app `properties[0].address` first, falls back to parsing `deal.propertyAddress` string
- Motor vehicle search (CRS102) not configured on sandbox account — needs CRS to enable

### Current State
- **Branch:** `main` (up to date)
- **PRs merged:** #19 (full product suite), #20 (checklist redesign + report persistence)
- **PR pending:** #21 (property address fix) — also included in handoff/session-8
- **Build:** Vercel production deployed from PR #20
- **CRS sandbox:** Currently disabled (CRS114) — needs CRS support to re-enable
- **Vercel:** Auto-deploying on merge

### Test Applications (in DB)
| Product | App ID | Deal ID | Borrower |
|---------|--------|---------|----------|
| Equifax Credit | USDV-FA-937DDE74 | DEAL-857CCFE3 | ABBXAQH ZELUWH |
| Experian Credit | USDV-FA-E0FD05C2 | DEAL-1FE2BEFA | ANDERSON LAURIE |
| TransUnion Credit | USDV-FA-20480CBA | DEAL-86A33302 | ZELNINO WINTER |
| Criminal + Eviction | USDV-FA-CA8D6164 | DEAL-73860396 | JONATHAN CONSUMER |
| Eviction | USDV-FA-D014073B | DEAL-7D3BD43A | HAROLD CHUANG |
| OFAC + Watchlist | USDV-FA-EAF323F8 | DEAL-8D0E8A8A | SHARIFF OMAR MOHAMMED |
| Bankruptcy | USDV-FA-A81AED34 | DEAL-43EE50D5 | PETER HILL |
| Lien & Judgment | USDV-FA-5ECB9EA4 | DEAL-D5CD6289 | LANE BAIRD |
| PitchPoint BLJ | USDV-FA-852D9158 | DEAL-66B4CA7F | KELLY RUSSELL |
| PitchPoint Foreclosure | USDV-FA-99BB4DD9 | DEAL-DAE5531E | LAURA JUAREZ |

### What Might Come Next
- Re-enable CRS sandbox — contact support@crscreditapi.com about rate limits and re-enable
- Test all CRS orders through the Inspire UI once sandbox is back
- Switch to CRS production credentials once sandbox testing is validated
- Credit score extraction from CRS response JSON for deal sizing
- PDF report generation/storage for credit reports
- Quote Generation & Term Sheets (Phase 4)
- Xactus 360 integration (second credit vendor)

### Files Changed (Session 8)

**New files:**
- `src/app/api/admin/vendor-reports/route.ts` — GET endpoint for vendor reports
- `src/components/operations/vendor-report-viewer.tsx` — report viewer with expandable JSON
- `docs/vendors/crs-credit/SANDBOX-TEST-DATA.md` — sandbox test data reference

**Modified files:**
- `src/lib/crs-credit.ts` — 7 new product functions, PDF path fixes
- `src/app/api/admin/vendor-orders/crs/route.ts` — vendorReports persistence, Drive upload, property address auto-resolve, 6 new product cases
- `src/components/operations/loan-detail-page.tsx` — sub-tabs split, inline upload handler
- `src/components/operations/borrower-checklist-panel.tsx` — inline upload per item
- `src/components/operations/internal-checklist-panel.tsx` — inline upload per item, 7 new CRS buttons
- `src/lib/checklist.ts` — 7 new internal checklist items
- `docs/DEVELOPMENT-LOG.md` — session 8 entry
- `docs/SESSION-HANDOFFS.md` — session 8 handoff

---

## Session Handoff — 2026-03-17 (Session 7)

### What Was Completed This Session

**CRS Credit API Integration**
- Built complete CRS Credit API client library (`src/lib/crs-credit.ts`) with JWT auth, token caching, auto-retry on 401
- Tri-merge prequal credit reports (Equifax, Experian, TransUnion FICO 9) pulled in parallel
- Criminal and eviction reports via CIC
- OFAC / Global Watchlist screening via LexisNexis
- Lien & judgment search via LexisNexis
- Credit report PDF retrieval by requestId

**Vendor Order System**
- Unified API endpoint at `/api/admin/vendor-orders/crs` — handles all product types through a single route
- Resolves borrower info through multiple fallback paths (deal → full app → prequal → direct app lookup)
- Works without a pipeline deal — can pull credit on any full app or prequal directly
- Handles both JSONB field patterns: `fullName` vs `firstName`/`lastName`, `currentAddress` vs `address`/`city`/`state`/`zip`
- Auto-decrypts SSN, auto-updates checklist items, logs activity

**One-Click CRS Ordering UI**
- CRS order buttons on internal checklist: "Tri-Merge Credit (CRS)", "Criminal + Eviction (CRS)", "OFAC Screening (CRS)"
- Loading spinners, persistent per-item error display, alongside manual "Order" button
- Added `ofac_screening` checklist item

**Documentation & Infrastructure**
- CRS Credit API reference at `docs/vendors/crs-credit/API-REFERENCE.md`
- Vendor credentials/collections added to `.gitignore`
- CRS sandbox env vars configured on Vercel
- Updated EXECUTIVE-SUMMARY.md GitHub org references
- PRs #8 through #17 all merged to main

### Key Technical Details
- CRS sandbox URL is `https://api-sandbox.stitchcredit.com/api` (the `/api` path prefix is critical)
- CRS login returns JWT token valid for 1 hour; client caches with 60s buffer before expiry
- Full apps store guarantor data differently than expected: `fullName` instead of `firstName`/`lastName`, `currentAddress`/`currentCity`/`currentState`/`currentZip` instead of `address`/`city`/`state`/`zip`
- SSN in full apps may be stored as plaintext with dashes (e.g., `552-49-2213`) or encrypted — code handles both
- Each CRS sandbox bureau requires different test SSNs (666-xx-xxxx prefix) — no single identity works across all 3
- Frontend passes application IDs (USDV-FA-xxx) not deal IDs (DEAL-xxx) — API resolves both
- `vendorReports` schema table added (from PR #12) for future report storage
- Vercel auto-deploys on merge to main, but manual `vercel --prod` needed after env var changes

### Current State
- **Branch:** `main` (up to date with origin)
- **Build:** Vercel production live on all 3 domains
- **PRs merged this session:** #8 (exec summary refs), #11 (CRS API reference), #12-17 (CRS integration + bug fixes)
- **CRS sandbox:** Account currently showing "Account Disabled" — needs CRS support to re-enable
- **CRS production:** Credentials available (`USDVCapCOPAPI`) but not yet configured
- **Test app:** `USDV-FA-3B9B3F6E` has sandbox test data (Jonathan Consumer, SSN 666-44-3321)

### What Might Come Next
- **Re-enable CRS sandbox** — contact CRS support or get fresh sandbox credentials
- **Switch to CRS production** — swap env vars to production host/credentials for real credit pulls
- **Xactus 360 integration** — second credit vendor, API reference still pending
- **Store report results** — save credit/criminal/OFAC data to `vendorReports` table for retrieval
- **Credit report PDF storage** — download PDFs from CRS and upload to Google Drive
- **Score extraction** — parse FICO scores from credit report JSON, display on checklist and borrower tab
- **Quote Generation & Term Sheets (Phase 4)** — pricing engine from Section 11
- **Evan onboarding** — share executive summary, walk through PR workflow

### Files Changed (Session 7)
**New files (3):**
- `src/lib/crs-credit.ts` — CRS Credit API client library
- `src/app/api/admin/vendor-orders/crs/route.ts` — Unified vendor order endpoint
- `docs/vendors/crs-credit/API-REFERENCE.md` — CRS Credit API reference

**Modified files (6):**
- `.gitignore` — vendor credentials and JSON exclusions
- `src/components/operations/internal-checklist-panel.tsx` — CRS buttons, loading, errors
- `src/components/operations/loan-detail-page.tsx` — CRS order handler, dealId prop
- `src/lib/checklist.ts` — added ofac_screening item
- `src/lib/db/schema.ts` — added vendorReports table
- `docs/EXECUTIVE-SUMMARY.md` — GitHub org reference updates

---

## Session Handoff — 2026-03-16 (Session 6)

### What Was Completed This Session

**Pipeline Kanban Board (Phase 8)**
- New `deals` table linking quick apps, prequals, and full apps into unified pipeline records
- 8 pipeline stages: Prospect → Application → Quote → Initial UW → Processing → Underwriting → Closing → Funded (+ Archived)
- Kanban board UI at `/pipeline` with horizontal scrolling columns, deal cards, drag-and-drop stage transitions
- Deal cards show: borrower name, property, loan amount, type, days-in-stage, task count, priority, assignee
- Health color coding (green/yellow/red) based on SLA and overdue tasks
- Backward stage moves require a reason (modal dialog)
- Filter bar: loan type, assignee, priority
- Sync button backfills existing applications into deals table

**Task Management (Lightweight Phase 9)**
- New `tasks` table with per-deal task tracking
- Slide-out task panel from any deal card
- Quick-add form with category, priority, due date
- Checkbox completion/reopening
- 6 categories, 4 priority levels, overdue detection

**Auto-Wiring**
- Quick app submission auto-creates pipeline deal in "Prospect"
- Promote quick→prequal links prequal to existing deal
- Promote prequal→full links full app and advances to "Application" stage

**Team Workflow & Infrastructure**
- GitHub org `USDVCapital-Dev` created (Team plan, 3 seats) — repo transferred from personal account
- Branch protection on `main`: requires 1 PR approval, dismiss stale reviews, enforce_admins off
- DNS cutover: inspire/borrow/upload.usdvcapital.com → Vercel (was Cloudflare Tunnel → VPS)
- Cloudflare DNS records changed from CNAME→tunnel to A record 76.76.21.21 (Vercel)
- Vercel env vars: added GOOGLE_SERVICE_ACCOUNT_KEY_JSON and GOOGLE_DRIVE_ROOT_FOLDER_ID
- Vercel reconnected to `USDVCapital-Dev/Inspire` after repo transfer
- Google Drive auth updated to support both file path (VPS) and inline JSON (Vercel)
- Installed and authenticated `gh` CLI and `vercel` CLI on VPS2
- New SSH key (`~/.ssh/id_ed25519_user`) configured via `~/.ssh/config` for user-level GitHub access
- Todd's first PR walkthrough: PRs #2-5 created, reviewed, squash-merged
- Updated `/handoff` skill to use PR workflow instead of direct push to main
- Roam ↔ GitHub integration connected (org connector + personal account linked)
- Executive summary (`docs/EXECUTIVE-SUMMARY.md`) rewritten for Evan onboarding
- `docs/SESSION-HANDOFFS.md` created for persistent handoff history
- GitHub Pro refund ticket submitted (redundant after org Team plan)

### Key Technical Details
- `deals` table uses denormalized display fields (borrowerName, loanAmount, etc.) for fast card rendering without joins
- Stage history tracked as JSONB array with enter/exit timestamps and reasons
- Pipeline GET endpoint returns deals with computed fields (daysInStage, taskCounts) and groups by stage
- Sync endpoint handles complex linking across 3 app tiers (quick→prequal→full) with deduplication
- `google-drive.ts` now checks `GOOGLE_SERVICE_ACCOUNT_KEY_JSON` first, falls back to `GOOGLE_SERVICE_ACCOUNT_KEY_FILE`
- Branch protection `enforce_admins: false` lets Todd bypass in emergencies
- Repo transferred from `USDVCapital/Inspire` to `USDVCapital-Dev/Inspire` — GitHub auto-redirects old URLs
- VPS SSH key was registered as deploy key (only worked for old repo); new user-level key generated and configured in `~/.ssh/config`
- Cloudflare Tunnel still running on VPS but no traffic routed to it (dormant fallback)
- VPS2: 8GB RAM, 2 CPU — builds OOM if PM2 running simultaneously (no longer relevant since Vercel handles production builds)

### Current State
- **Branch:** `main` (up to date with origin)
- **Repo:** `github.com/USDVCapital-Dev/Inspire` (Team plan org)
- **All PRs merged:** #2 (Google Drive fix), #3 (dev log), #4 (session handoffs), #5 (executive summary)
- **Build:** Vercel production deploy live on all 3 domains, connected to new org
- **VPS PM2:** Still running on port 3001 but no traffic reaching it
- **Vercel:** Auto-deploying from GitHub on merge to main
- **Roam:** GitHub integration active (org + personal)

### What Might Come Next
- **Quote Generation & Term Sheets (Phase 4)** — pricing engine from Section 11 of underwriting manual, rate lock workflow
- **Pipeline enhancements** — deal detail drawer/modal from card click, inline edit of assignee/priority/target close
- **Task auto-creation** — auto-seed tasks when a deal enters certain stages (e.g., "Order appraisal" when entering Processing)
- **Credit Memo Generation (Phase 7)** — underwriting summary document
- **Pricing Engine (Phase 4)** — Section 11 rate tables, points, adjustments
- **Stop VPS PM2** — once confident Vercel is stable, stop the PM2 process and optionally the Cloudflare Tunnel
- **Evan onboarding** — share executive summary link, walk through PR workflow, ensure he can clone from USDVCapital-Dev/Inspire

### Files Changed (Session 6)
**New files (8):**
- `src/app/api/admin/pipeline/route.ts` — pipeline GET with task counts and stage grouping
- `src/app/api/admin/pipeline/sync/route.ts` — backfill deals from existing applications
- `src/app/api/admin/pipeline/[id]/stage/route.ts` — stage transitions with validation and history
- `src/app/api/admin/tasks/route.ts` — task GET/POST/PATCH
- `src/app/api/admin/tasks/[dealId]/route.ts` — tasks for a specific deal
- `src/components/operations/pipeline-board.tsx` — Kanban board with drag-drop
- `src/components/operations/pipeline-card.tsx` — deal card component
- `src/components/operations/task-panel.tsx` — slide-out task management panel

**Modified files (9):**
- `src/lib/db/schema.ts` — added `deals` and `tasks` tables with indexes
- `src/lib/constants.ts` — pipeline stages, task categories/priorities, activity types
- `src/app/(operations)/pipeline/page.tsx` — full Kanban page with filters and sync
- `src/app/api/quick-apply/route.ts` — auto-create deal on submission
- `src/app/api/admin/promote/quick-to-prequal/route.ts` — link prequal to deal
- `src/app/api/admin/promote/prequal-to-full/route.ts` — link full app + advance stage
- `src/lib/google-drive.ts` — support inline JSON credentials for Vercel
- `next.config.ts` — fixed deprecated middlewareClientMaxBodySize → proxyClientMaxBodySize
- `CLAUDE.md` — updated schema table count (15) and API route docs
