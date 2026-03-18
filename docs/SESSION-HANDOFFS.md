# Session Handoffs

Full handoff summaries from each build session. Newest first. These are designed to be pasted into a new Claude Code conversation to resume work seamlessly.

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
