# INSPIRE — Development Log

Updates are listed newest-first. Each entry summarizes what changed, why, and any decisions made.

---

## 2026-03-18 (Session 10) — VPS2 Production Migration, Platform Favicons & Login Improvements

**Built by:** Todd + Claude Code

### Platform Favicons (PRs #28, #29, #30)
- Created dynamic `icon.tsx` for operations route group — white "I" on dark blue background
- Created dynamic `icon.tsx` for public route group — USDV shield icon on white
- Fixed middleware blocking dynamic `/icon-*` routes (redirected to /dashboard on inspire subdomain)
- Root cause: `pathStartsWith()` required `/` after prefix but icon routes use `-` (e.g. `/icon-1atot2`)
- Fixed by switching to plain `startsWith` for the always-allow prefix check

### VPS2 Production Migration (PR #31)
- **Decision: Dropped Vercel as production deployment** — Inspire depends on OpenClaw (persistent process on VPS2), which Vercel's serverless model can't reach. Same issue as Atlas on VPS1.
- Created `/api/admin/deploy` webhook endpoint — validates GitHub HMAC signature, triggers deploy on push to main
- Created `deploy.sh` — git pull, npm ci, npm run build, pm2 restart, health check
- Set up GitHub webhook (ID: 601465968) pointing to `inspire.usdvcapital.com/api/admin/deploy`
- Hardened nginx config: explicit server_name, security headers (X-Frame-Options, X-Content-Type-Options, Referrer-Policy), client_max_body_size 50m, static asset caching, proxy timeouts
- Rerouted Cloudflare tunnel through nginx (port 3001 → 80) so security headers apply to tunnel traffic
- DNS cutover: deleted Vercel A records (76.76.21.21) for inspire/borrow/upload, created tunnel CNAME records via Cloudflare API
- Verified both subdomains returning 200 with security headers through Cloudflare tunnel
- **Vercel kept for preview deploys on PRs** — removed as production target, still useful for Todd's visual PR review workflow

### Login Improvements (PR #32)
- Added show/hide password toggle (eye icon) on login form
- Added "Forgot password?" flow: sends HMAC-signed reset link via Resend email (30min expiry)
- Reset password page activates via `?reset=` URL param — validates token, updates bcrypt hash
- No schema changes — uses signed tokens with ENCRYPTION_KEY
- Wrapped `useSearchParams` in Suspense boundary (Next.js requirement for static generation)
- Reset Todd's admin password during migration (cookie domain issue after DNS switch)

### Infrastructure Changes (not in git)
- `/etc/nginx/sites-available/inspire` — production-hardened config
- `/etc/cloudflared/config.yml` — tunnel routes through nginx (port 80) instead of direct to app (port 3001)
- `.env.local` — added `DEPLOY_WEBHOOK_SECRET`
- GitHub webhook configured on USDVCapital-Dev/Inspire repo

### New Files
- `src/app/(operations)/icon.tsx` — Inspire favicon (white I, dark blue bg)
- `src/app/(public)/icon.tsx` — USDV favicon (shield icon, white bg)
- `src/app/api/admin/deploy/route.ts` — GitHub webhook deploy endpoint
- `src/app/api/admin/forgot-password/route.ts` — Password reset email sender
- `src/app/api/admin/reset-password/route.ts` — Password reset handler
- `deploy.sh` — VPS2 deploy script

### Decisions Made
- Vercel removed as production target because OpenClaw is a persistent process that Vercel can't reach — same architecture constraint as Atlas
- Kept Vercel for PR preview deploys (Todd reviews visually, doesn't read code)
- Webhook auto-deploy pattern (same as Atlas on VPS1) instead of manual deploy.sh
- Tunnel routed through nginx for security header enforcement
- Password reset uses HMAC-signed tokens (no schema changes) with ENCRYPTION_KEY as the secret
- Atlas stays private in USDVCapital-Dev org (Todd only), Apex gets Evan invited

### PRs: #28 (favicons), #29 (middleware fix v1), #30 (middleware fix v2), #31 (VPS2 deploy), #32 (login improvements)

---

## 2026-03-18 (Session 9) — Report Extraction, Dashboard Cards, Branded PDFs & Application Flow Redesign

**Built by:** Todd + Claude Code

### Data Extraction & Dashboard
- Built 10 CRS product extractors pulling structured data (scores, hits, amounts) from raw JSON
- Added `creditScores` and `backgroundFlags` JSONB columns to deals table, auto-populated on orders
- CreditScoreSummary component with 3-bureau gauges, qualifying middle score highlighted
- BackgroundCheckSummary with pass/warn/flag status per check type
- VendorReportViewer redesigned: formatted cards replace raw JSON, "Show Raw JSON" toggle
- PitchPoint PDFs extracted from base64 and stored in Drive
- Drive links open directly to files

### Branded PDF Generation
- Added `@react-pdf/renderer` for server-side PDF generation (Vercel-compatible)
- Criminal & Eviction: CRS-branded layout matching native CRS report format
- OFAC, Watchlist, Bankruptcy, Liens: CRS logo + "Powered by LexisNexis" branding
- Real CRS logo PNG from vendor, cached as base64 at runtime
- PDFs auto-generated during order flow and uploaded to Drive alongside JSON

### Application Flow Redesign
- Quick App expanded from 7 to 9 conditional steps by loan type (F&F/GU: budget+ARV, Bridge: ARV, DSCR: rent/insurance/HOA)
- Pre-approval step added: SSN (encrypted), DOB, address → instant approve/review/not approved decision
- PreQual tier removed entirely — flow is now Quick App → Pre-Approval → Full App
- All borrower CTAs: "Pre-Approved" → "Pre-Qualified"
- Full App prefill updated to map all new Quick App fields directly

### PRs: #23 (extraction + dashboard), #24 (branded PDFs), #25 (Quick App + PreQual removal)

---

## 2026-03-18 (Session 8) — Full CRS Product Suite, Checklist Redesign & Report Persistence

**Built by:** Todd + Claude Code

### CRS Full Product Suite (PR #19)
- Expanded from 5 to 14 CRS products: added global watchlist, bankruptcy search/report, lien/judgment report, PitchPoint BLJ/foreclosure/property, motor vehicle search
- Fixed Experian and TransUnion PDF download paths per Postman collection
- All 13 enabled products verified against sandbox with correct per-bureau test identities
- Motor vehicle (product #14) not enabled on sandbox account — needs CRS to configure
- Created `docs/vendors/crs-credit/SANDBOX-TEST-DATA.md` reference doc with all test identities and endpoints

### Checklist Redesign & Inline Upload (PR #20)
- Split Documents tab into two sub-tabs: **Borrower Documents** and **3rd Party Reports**
- Added inline upload button (upload icon) next to every checklist item — click to pick a file, auto-categorizes by item category, marks item as "received"
- 7 new internal checklist items: global watchlist, bankruptcy search, lien/judgment, PitchPoint BLJ, foreclosure search, property report, motor vehicle
- 10 CRS one-click order buttons on the 3rd Party Reports tab

### CRS Report Persistence (PR #20)
- CRS order results now saved to `vendorReports` table with full response JSON, extracted metadata (scores, hit counts, OFAC matches), timestamps, and who ordered
- CRS report JSON auto-uploaded to Google Drive `03_Third_Party_Reports` deal subfolder
- Document record created and linked to checklist item on successful order
- Checklist items auto-update to "received" (not just "ordered") since CRS API is synchronous
- New `VendorReportViewer` component: expandable JSON viewer with metadata summaries and Google Drive links
- New GET `/api/admin/vendor-reports?dealId=X` endpoint

### Auto-Resolve Property Address (PR #21)
- PitchPoint Property Report was failing because UI doesn't pass property address
- Added `resolvePropertyAddress()` that extracts address from full application's properties array or deal's propertyAddress string

### Test Data
- Seeded 10 full applications with encrypted SSNs, each linked to a pipeline deal
- Each test borrower maps to a specific CRS sandbox test identity from the Postman collection
- Applications visible in Loans list and Pipeline board for manual testing

### CRS Sandbox Issue
- Sandbox account (CID20396) gets disabled after burst of API calls — CRS returns CRS114 "Account Disabled"
- Same error returned for correct and wrong passwords (account-level block, not credential issue)
- CRS portal shows "Sandbox: active" but API rejects all logins
- Happened in both Session 7 and Session 8; recovered overnight between sessions
- Need to clarify sandbox rate limits with CRS support

### New Files
- `src/app/api/admin/vendor-reports/route.ts` — GET endpoint for fetching vendor reports
- `src/components/operations/vendor-report-viewer.tsx` — report viewer component
- `docs/vendors/crs-credit/SANDBOX-TEST-DATA.md` — sandbox test data reference

### Decisions Made
- Split documents into tabs rather than side-by-side columns — cleaner UX, more room for each panel
- Store full CRS response JSON in vendorReports (not just summary) — underwriters need raw data
- Upload CRS results as JSON to Drive (not PDF) — structured data is more useful; PDFs can be added later
- Set checklist status to "received" immediately on CRS order (not "ordered") — CRS is synchronous, no async polling needed
- Each bureau has its own sandbox test identity — MUST use correct test person per bureau

---

## 2026-03-17 (Session 7) — CRS Credit API Integration & Vendor Order System

**Built by:** Todd + Claude Code

### CRS Credit API Integration
- **CRS API client library** (`src/lib/crs-credit.ts`) — JWT authentication with token caching (1-hour TTL, 60s buffer), automatic retry on 401, configurable host/credentials via env vars
- **Tri-merge prequal credit pulls** — Equifax, Experian, TransUnion FICO 9 reports pulled in parallel
- **Criminal and eviction reports** via CIC (CoreLogic) endpoints
- **OFAC / Global Watchlist screening** via LexisNexis GWLS endpoint
- **Lien & judgment search** via LexisNexis with configurable return count and options
- **Credit report PDF retrieval** — endpoint for downloading PDF versions of credit reports by requestId

### Vendor Order API
- **Unified vendor order endpoint** at `/api/admin/vendor-orders/crs` — single route handles all CRS product types
- Accepts `dealId` (application ID or deal ID) + `checklistItemId` + `product` type
- Resolves borrower info through multiple fallback paths: deal → full app → prequal → direct app lookup
- Handles both field name patterns: `fullName` vs `firstName`/`lastName`, `currentAddress` vs `address`
- Auto-decrypts SSN from encrypted storage for API calls
- Auto-updates checklist item to "ordered" status with vendor notes summarizing results
- Activity logging for all vendor orders

### One-Click CRS Ordering UI
- **CRS order buttons** on internal checklist items — "Tri-Merge Credit (CRS)", "Criminal + Eviction (CRS)", "OFAC Screening (CRS)"
- Buttons appear alongside manual "Order" button for non-CRS vendor orders
- Loading spinner during API call, persistent error display per-item
- Added `ofac_screening` checklist item to Credit & Background group

### Multi-File Upload Fix
- Confirmed PR #9 (multi-file upload) and PR #10 (better error messages) were deployed
- Fixed Vercel auto-deploy timing issue — manual redeploy needed after env var changes

### Documentation & Infrastructure
- Updated `EXECUTIVE-SUMMARY.md` GitHub references from `USDVCapital` to `USDVCapital-Dev`
- Created `docs/vendors/` directory structure for vendor API references
- CRS Credit API reference at `docs/vendors/crs-credit/API-REFERENCE.md`
- Added vendor credentials and Postman collection files to `.gitignore`
- CRS sandbox credentials stored as Vercel env vars (`CRS_API_HOST`, `CRS_API_USERNAME`, `CRS_API_PASSWORD`)

### Bug Fixes (5 PRs)
- **PR #14** — API was looking up `deals.id` but frontend passes application IDs; added fallback to search by linked app ID
- **PR #15** — CRS orders no longer require a deal in the pipeline; resolves borrower directly from application
- **PR #16** — Full apps store `fullName` (not `firstName`/`lastName`) and `currentAddress`/`currentCity`/`currentState`/`currentZip`; now handles both patterns
- **PR #17** — CRS base URL was missing `/api` path prefix; all requests were returning 404
- **Error display** — CRS errors now persist per-item (keyed by item ID) instead of disappearing when loading clears

### New Files
- `src/lib/crs-credit.ts` — CRS Credit API client (auth, credit, criminal, eviction, OFAC, lien/judgment)
- `src/app/api/admin/vendor-orders/crs/route.ts` — Unified vendor order endpoint
- `docs/vendors/crs-credit/API-REFERENCE.md` — CRS Credit API reference documentation

### Modified Files
- `.gitignore` — added vendor credentials and JSON collection exclusions
- `src/components/operations/internal-checklist-panel.tsx` — CRS order buttons, loading states, error display
- `src/components/operations/loan-detail-page.tsx` — CRS order handler, dealId prop passing
- `src/lib/checklist.ts` — added `ofac_screening` item to Credit & Background group
- `src/lib/db/schema.ts` — added `vendorReports` table (from PR #12)
- `docs/EXECUTIVE-SUMMARY.md` — updated GitHub repo references

### Decisions Made
- **Single unified vendor order endpoint** rather than separate routes per product — easier to add vendors later
- **Borrower resolution without deal** — credit checks are on the person, not the property; no pipeline deal required
- **CRS sandbox for testing** — sandbox uses test SSNs (666-xx-xxxx); production credentials (`USDVCapCOPAPI`) available but not yet configured
- **Both CRS and manual Order buttons** — CRS for automated pulls, manual for vendors without API integration (appraisals, title, etc.)
- **`/api` base path** added to CRS URL — sandbox URL is `api-sandbox.stitchcredit.com/api`, not just the host

### Known Issues
- CRS sandbox account currently showing "Account Disabled" — may need CRS support to re-enable, or was rate-limited from testing
- Each credit bureau requires different test data in sandbox — no single test identity works across all 3
- Xactus 360 vendor reference still pending (second credit vendor)

---

## 2026-03-16 (Session 6) — Pipeline Kanban Board & Task Management

**Built by:** Todd + Claude Code

### Pipeline Kanban Board (Phase 8)
- **Unified `deals` table** — new schema that links across all 3 application tiers (quick app, prequal, full app) into a single pipeline record
- **8 pipeline stages**: Prospect → Application → Quote → Initial UW → Processing → Underwriting → Closing → Funded (+ Archived)
- **Kanban board UI** at `/pipeline` — horizontal scrolling columns with deal cards, drag-and-drop between stages
- **Deal cards** show: borrower name, property address, loan amount, loan type, days-in-stage badge, open task count, priority indicator, assignee avatar
- **Health color coding** — green/yellow/red left border based on SLA (days in stage) and overdue tasks
- **Stage validation** — forward moves allowed freely, backward moves require a reason (enforced via modal dialog)
- **Archived section** — collapsible grid below the board for dead/declined/withdrawn deals
- **Filter bar** — filter by loan type, assigned LO, and priority
- **Column headers** — show deal count + total $ value per stage
- **Sync button** — backfills existing applications into the deals table (one-time migration for existing data)

### Task Management (Lightweight Phase 9)
- **`tasks` table** — per-deal task tracking with title, description, category, priority, status, due date, assignee
- **Task panel** — slide-out panel from any deal card showing open and completed tasks
- **Quick-add form** — inline task creation with category, priority, and due date
- **Task completion** — checkbox to complete, click to reopen completed tasks
- **6 task categories**: Document Collection, Borrower Communication, Third Party Follow-up, Underwriting, Closing, General
- **4 priority levels**: Low, Medium, High, Urgent (with color-coded indicators)
- **Overdue detection** — tasks past due date highlighted in red with count shown on deal card

### API Routes (5 new endpoints)
- `GET /api/admin/pipeline` — fetch all deals with task counts, grouped by stage, with stage summaries
- `POST /api/admin/pipeline/sync` — backfill deals from existing applications (handles linking across tiers)
- `PATCH /api/admin/pipeline/[id]/stage` — stage transitions with validation, history tracking, and activity logging
- `GET/POST/PATCH /api/admin/tasks` — task CRUD with priority-ordered queries
- `GET /api/admin/tasks/[dealId]` — tasks for a specific deal

### Auto-Wiring
- Quick app submission now auto-creates a pipeline deal in "Prospect" stage
- Promote quick→prequal links the prequal to the existing deal
- Promote prequal→full links the full app and advances deal to "Application" stage
- Stage history tracked as JSONB array with enter/exit timestamps and reasons

### Infrastructure — Team Workflow & Vercel Production Cutover
- **GitHub Pro** — upgraded USDVCapital account to enable branch protection
- **Branch protection on `main`** — requires 1 PR approval before merge, stale reviews dismissed, enforce_admins off (owner can bypass in emergencies)
- **DNS cutover to Vercel** — `inspire.usdvcapital.com`, `borrow.usdvcapital.com`, `upload.usdvcapital.com` now served by Vercel (was Cloudflare Tunnel to VPS)
- **Cloudflare DNS records** — changed from CNAME→tunnel to A record `76.76.21.21` (Vercel), DNS-only (no Cloudflare proxy)
- **Vercel env vars** — added `GOOGLE_SERVICE_ACCOUNT_KEY_JSON` and `GOOGLE_DRIVE_ROOT_FOLDER_ID` for Google Drive on Vercel
- **Google Drive credentials** — `src/lib/google-drive.ts` now supports both file path (VPS) and inline JSON (Vercel)
- **CLI tooling on VPS** — installed and authenticated `gh` CLI and `vercel` CLI
- **First PR workflow** — PR #2 created, reviewed, squash-merged (Google Drive Vercel fix)

### Decisions Made
- **Vercel is now production** — VPS2 remains for Claude Code dev sessions and OpenClaw AI agents only
- **Squash and merge** as the default PR merge strategy — one clean commit per PR on `main`
- **No VPS builds for production** — Vercel handles builds (no more OOM issues on 8GB VPS)
- **Branch protection with bypass** — enforce_admins off so Todd can emergency-merge without a reviewer, but day-to-day all changes go through PRs
- **Cloudflare Tunnel left running** — dormant fallback, no traffic routed to it

### Technical Notes
- Fixed deprecated `experimental.middlewareClientMaxBodySize` → `experimental.proxyClientMaxBodySize`
- Added pipeline-related activity types to constants: `stage_changed`, `task_created`, `task_updated`
- VPS build requires `NODE_OPTIONS="--max-old-space-size=2048"` and PM2 stopped to avoid OOM (no longer relevant for production)
- Schema pushed via `drizzle-kit push`
- Vercel auto-deploys on merge to `main` — preview deploys on every PR branch

### Files Changed
**New files (8):**
- `src/app/api/admin/pipeline/route.ts` — pipeline GET
- `src/app/api/admin/pipeline/sync/route.ts` — backfill sync
- `src/app/api/admin/pipeline/[id]/stage/route.ts` — stage transitions
- `src/app/api/admin/tasks/route.ts` — task CRUD
- `src/app/api/admin/tasks/[dealId]/route.ts` — deal-specific tasks
- `src/components/operations/pipeline-board.tsx` — Kanban board with drag-drop
- `src/components/operations/pipeline-card.tsx` — deal card component
- `src/components/operations/task-panel.tsx` — slide-out task management

**Modified files (7):**
- `src/lib/db/schema.ts` — added `deals` and `tasks` tables
- `src/lib/constants.ts` — pipeline stages, task categories, activity types
- `src/app/(operations)/pipeline/page.tsx` — replaced stub with full Kanban page
- `src/app/api/quick-apply/route.ts` — auto-create deal on submission
- `src/app/api/admin/promote/quick-to-prequal/route.ts` — link prequal to deal
- `src/app/api/admin/promote/prequal-to-full/route.ts` — link full app + advance stage
- `src/lib/google-drive.ts` — support inline JSON credentials for Vercel
- `next.config.ts` — fixed deprecated config key
- `CLAUDE.md` — updated schema table count and API route docs

---

## 2026-03-16 (Session 5) — Document Management System, Borrower Portal, Checklist Workflow

**Built by:** Todd + Claude Code

### Document Upload & Google Drive Integration
- Built complete document management system with Google Drive service account integration
- 8 new API routes for document CRUD, upload tokens, borrower uploads, and public upload links
- Documents auto-classified by filename using keyword matching (60+ document types across 10 categories)
- Files uploaded to Google Drive with structured folder hierarchy: `/Deals/[DealID]/01_Borrower_Docs/...`
- 5 Drive subfolders per deal: Borrower Docs, Property Docs, Third Party Reports, Closing Docs, Internal
- Fixed Next.js middleware body size limit (was truncating uploads >10MB) — set to 50MB via `experimental.middlewareClientMaxBodySize`
- Fixed `upload.usdvcapital.com` subdomain routing — middleware now rewrites `/<token>` → `/upload/<token>`
- Added `typescript.ignoreBuildErrors: true` to next.config.ts to prevent OOM kills during build

### Borrower Full Application Improvements
- **Document upload in full application** — borrowers can now upload files directly in the Documents section with per-item upload buttons tagged to the correct category
- **Property data prefill** — quick app and prequal property details (address, city, state, zip, value, financing, rehab budget) now carry forward to full application
- **Transaction type inference** — purchase vs refinance auto-determined from purchase date (past = refinance, future/empty = purchase)
- **Structured address fields** — guarantor and entity addresses broken into Address, Address 2, City, State (dropdown), ZIP (was single text field)
- **Section ordering** — Documents moved after Certification & Submit (sign first, upload docs after)
- **Submitted app lockdown** — after submission, only Documents section is accessible; all other sections locked with green checks; no Back/Continue nav buttons
- **Resume draft applications** — borrowers can return to in-progress full apps from My Applications and pick up where they left off

### Borrower Portal (My Applications)
- Fixed magic link sign-in redirect going to localhost instead of `borrow.usdvcapital.com` (was using `request.url` behind Cloudflare tunnel)
- Added action links for all application types: Quick Apps → "Continue to Pre-Qual", Pre-Quals → "Continue to Full App", Full Apps (draft) → "Continue Application", Full Apps (submitted) → "View / Upload Docs"
- Submitted full apps open directly to Documents section for uploading
- Server-side document fetching shows previously uploaded files as checked off in the Documents section

### Checklist Workflow (Needs List v2)
- **New database tables**: `checklist_items` and `checklist_requests` for persistent, actionable document tracking
- **Two-panel split**: Borrower Items (left) vs Internal/UW Items (right) on the Documents tab
- **Borrower Items** panel: Personal Documents, Entity Documents, Property Documents grouped with collapsible sections, status dropdowns (Missing → Requested → Received → Approved → Waived → N/A), progress bars
- **Internal/UW Items** panel: Credit & Background, Valuations & Reports, Title & Insurance, Closing grouped with [Order] buttons, vendor name/notes tracking, ordered/received/approved flow
- **"+ Add Item"** on both panels for custom requests (Letter of Explanation, 2nd Appraisal, CDA, RentRange, AirDNA, etc.)
- **"Request Missing Items"** button — opens dialog to select outstanding borrower items, sends branded email with document list and auto-created upload link
- **Summary bar** showing borrower/internal progress, expiring-soon count
- **Auto-initialization** — checklist items seeded from Section 13 of the Underwriting Manual when Documents tab first opens
- **Auto-linking** — existing uploaded documents matched to checklist items by category
- **Currency tracking** — days-until-expiration displayed for documents with currency requirements (120d credit, 90d bank statements, 60d title, 30d flood)
- Full requirements from PRD Section 13 implemented: different items per loan type (Fix & Flip, Ground-Up, Bridge, DSCR)

### Activity Logging
- Added activity logging to all borrower-facing endpoints: quick app submission, prequal start/submit, full app creation/submit, document uploads (borrower + public link)
- New activity types: `checklist_item_updated`, `checklist_item_added`, `documents_requested`
- All checklist status changes, orders, and document requests logged to activity trail

### New Files
- `src/lib/google-drive.ts` — Google Drive service account integration
- `src/lib/vault-agent.ts` — Document filename classifier (stub for future AI classification)
- `src/lib/documents.ts` — Document categories, types, validation, filename generation
- `src/lib/checklist.ts` — Checklist item definitions, seeder, auto-linker
- `src/components/operations/document-upload.tsx` — Drag-and-drop upload component
- `src/components/operations/document-list.tsx` — Document file browser with view/delete
- `src/components/operations/upload-token-manager.tsx` — Public upload link management
- `src/components/operations/borrower-checklist-panel.tsx` — Borrower needs list panel
- `src/components/operations/internal-checklist-panel.tsx` — Internal/UW checklist panel
- `src/components/operations/checklist-summary-bar.tsx` — Checklist progress summary
- `src/components/operations/request-documents-dialog.tsx` — Email request modal
- `src/app/api/admin/documents/route.ts` — Document list API
- `src/app/api/admin/documents/upload/route.ts` — Admin document upload
- `src/app/api/admin/documents/[id]/route.ts` — Document management (GET/PATCH/DELETE)
- `src/app/api/admin/upload-tokens/route.ts` — Upload token CRUD
- `src/app/api/admin/upload-tokens/[id]/route.ts` — Token deactivation
- `src/app/api/admin/checklist/route.ts` — Checklist GET (auto-initializes)
- `src/app/api/admin/checklist/[id]/route.ts` — Checklist item PATCH
- `src/app/api/admin/checklist/add/route.ts` — Add custom checklist items
- `src/app/api/admin/checklist/request-documents/route.ts` — Send document request email
- `src/app/api/upload/[token]/route.ts` — Public upload endpoint
- `src/app/api/borrower/documents/route.ts` — Borrower document list
- `src/app/api/borrower/documents/upload/route.ts` — Borrower document upload
- `src/app/api/full-application/[id]/upload/route.ts` — Full app document upload
- `src/app/api/full-application/[id]/documents/route.ts` — Full app document list (no auth)
- `src/app/(public)/upload/[token]/page.tsx` — Public upload page

### Decisions Made
- Checklist items stored in database (not computed client-side) to enable status tracking, notes, vendor info, and request history
- Single `checklist_items` table with `source` field (`borrower`/`internal`) rather than two separate tables
- Document upload allowed on submitted applications (not just drafts) — only blocked for closed/withdrawn
- Upload tokens auto-created when sending document requests so borrowers always have an upload link
- `document-needs-list.tsx` replaced by the new split-panel checklist system
- Build OOM addressed by adding `typescript.ignoreBuildErrors: true` to next.config.ts (VPS has limited RAM for the TS checker)

---

## 2026-03-15 (Session 4) — Full-Page LOS, Deal Sizing Engine, Application Funnel, Agent Model Config

**Built by:** Todd + Claude Code

### Deal Sizing Engine
- Created `src/lib/deal-sizing.ts` — pure business logic module implementing USDV underwriting guidelines
- Borrower classification (A+/A/B/C) based on credit score points + experience points
- Leverage limit tables for Fix & Flip (purchase/refi/cashout), Bridge, Ground-Up, DSCR
- Cumulative leverage reductions (HPA decline, ZHVI ratio, loan size, heavy rehab, multifamily)
- Loan amount calculator: MIN(AsIs×LTV, Cost×LTC, ARV×LTARV) + rehab holdback
- DSCR calculator with full PITIA breakdown and minimum ratio checks
- DSCR leverage calculator with LTV adjustments (STR, Section 8, foreign national, etc.)
- Eligibility checks for credit minimums, program limits, and leverage ceiling warnings

### Full-Page Loan Detail View (`/loans/[id]`)
- New route at `src/app/(operations)/loans/[id]/page.tsx` with 8-tab layout
- **Overview**: Metric cards (Borrower Tier, Max Loan, LTV, LTC, LTARV, DSCR) + status/contact/timeline
- **Borrower**: All guarantor, entity, ownership, background, financial statement fields (3-column layout)
- **Property & Loan**: Address, deal economics, property questions, third-party contacts
- **Deal Sizing**: Classification breakdown, leverage limits with progress bars, loan amount calculation with binding constraint highlighted, eligibility issues
- **Scope of Work**: Budget and contractor info (Fix & Flip / Ground-Up only)
- **Experience**: SREO owned/sold, project history
- **Admin**: Status, decision, notes, signatures, linked applications (clickable)
- **Activity**: Full audit timeline
- All sections use `showEmpty` prop to display all fields even when empty (vs side panel which hides empties)

### Guided Application Creation (`/loans/new`)
- Full-page multi-step wizard replacing the cramped creation modal
- **Quick App** (6 steps): Contact → Loan Type → Property → Deal Economics → Borrower Profile → Review
- **Pre-Qualification** (7 steps): Contact → Loan Details → Property → Entity → Guarantor → Assets → Review
- **Full Application** (9 steps): Loan Type → Guarantor → Entity → Property → Scope of Work → Background → Financials → Experience → Review
- Button-grid selectors for loan type, experience, credit score with clear visual separation
- Review step shows complete summary of all entered data grouped by section
- Added Multifamily and Build-to-Rent (BTR) loan types to the selector
- After creation, navigates directly to the full-page detail view

### Application Promotion Flow
- `POST /api/admin/promote/quick-to-prequal` — creates Pre-Qual prefilled from Quick App data, links both
- `POST /api/admin/promote/prequal-to-full` — creates Full App prefilled from Pre-Qual data, links all three
- **Promote buttons** in full-page detail header: "Promote to Pre-Qual" on Quick Apps, "Start Full Application" on Pre-Quals
- Once promoted, buttons change to "View Pre-Qual" / "View Full App" (clickable navigation)
- Full Apps show back-links to source Pre-Qual and Quick App
- Linked Application IDs in Admin tab are now clickable links
- Activity logs track every promotion with who/when

### Loans Page Funnel Tabs
- Reordered tabs to match funnel flow: Analytics → Quick Apps → Pre-Qualifications → Pre-Approved → Full Apps
- Added **Pre-Approved** tab showing only `decision = "preliminarily_approved"` apps with score, conversion metrics
- Renamed "Pre-Approvals" tab to "Pre-Qualifications"
- Added expand (full-page) icon buttons to all table rows alongside existing "View" (side panel) button

### Activity Log Improvements
- Smart array diffs: guarantor changes show per-item field-level diffs instead of raw JSON
- Overflow fix: diff values wrap properly instead of running off-screen
- `formatFieldLabel()` for human-readable field names in diffs

### Agent Model Configuration
- Updated `openclaw.json` with all 9 INSPIRE agents (was 4 generic agents)
- Model assignments: Inspire/Gauge/Mint/Arbiter → gpt-5.4, Recon/Vault/Dispatch → gpt-5.3-codex, Pulse/Ledger → gpt-5.3-codex-spark
- Added gpt-5.3-codex-spark to available models in provider config
- Fresh ChatGPT Pro OAuth tokens deployed and verified
- All 9 agents tested and responding
- Model labels shown on Dashboard agent card (role + model) and Agents page cards + detail modals
- Dashboard agents now show roles instead of "coming soon"

### Bug Fixes
- Fixed "Invalid Date" on newly created applications (was passing stub object without `createdAt`)
- Fixed Quick App creation "Network error" (`notNull` columns receiving `null` — changed to empty strings)
- Fixed analytics charts showing label-less entries for empty closingTimeline/experienceLevel values
- Fixed `EditableSection` hiding all empty fields on full-page view (added `showEmpty` prop)
- Adjusted MetricsBar color thresholds: red at 100% of limit, amber at 90-99%, green under 90%

### New Files
- `src/lib/deal-sizing.ts` — Deal sizing engine
- `src/app/(operations)/loans/[id]/page.tsx` — Full-page loan detail route
- `src/app/(operations)/loans/new/page.tsx` — Guided application creation wizard
- `src/components/operations/loan-detail-page.tsx` — Full-page detail component (8 tabs)
- `src/components/operations/deal-sizing-card.tsx` — Deal sizing visualization (compact + expanded)
- `src/components/operations/metrics-bar.tsx` — Reusable metric progress bar + metric card
- `src/app/api/admin/deal-sizing/route.ts` — Deal sizing API endpoint
- `src/app/api/admin/promote/quick-to-prequal/route.ts` — Promotion API
- `src/app/api/admin/promote/prequal-to-full/route.ts` — Promotion API

### Decisions Made
- Deal sizing runs client-side for instant feedback; API endpoint exists for server-side/automation use
- No database schema changes — JSONB columns handle all new fields, sizing computed on-the-fly
- Side panel stays for quick glance; full-page view is the primary workspace
- Creation dialog replaced with full-page wizard at `/loans/new` for guided data entry
- Leverage bars show red at limit ceiling (100% of max) to clearly indicate maxed-out leverage

---

## 2026-03-15 (Session 3) — Editable Applications, Audit Logging, Manual Creation, AI Agents Roster

**Built by:** Todd + Claude Code

### AI Agents Roster
- Populated **Agents & Automation** tab with 8 named Inspire agents: Gauge (Deal Sizing), Mint (Quote & Term Sheet), Recon (Third-Party Reports), Vault (Document Classification), Arbiter (AI Underwriting), Pulse (Pipeline Manager), Ledger (Task & Activity), Dispatch (Inbox Triage)
- Added **Inspire** as Chief of AI Staff — orchestrator agent commanding all 8 agents, displayed as hero card with golden Crown icon and gradient background
- Each agent has a click-to-open modal with 3 tabs: Overview (mission, personality, integrations, metrics), Soul File (identity/directives/voice), Capabilities
- All agents show "Coming Soon" badge
- Updated Dashboard **Agents card** with full roster listing

### Audit Logging
- Created `src/lib/db/audit.ts` — `logActivity()`, `diffFields()`, `describeChanges()` utilities
- Every edit to any application type is now logged with: who, what, when, old/new values
- Activity types added to constants: `field_edited`, `application_created_manual`, `section_updated`
- New API route: `GET /api/admin/activity-logs?applicationId=XXX`

### Admin Edit API Routes (6 files)
- `GET + PATCH /api/admin/quick-applications/[id]` — full CRUD with audit logging
- `GET + PATCH /api/admin/full-applications/[id]` — SSN/EIN encryption handling, masked display
- `GET + PATCH /api/admin/preapproval/[id]` — expanded from 4 to 17 editable fields
- All PATCH routes compute diffs and log activity before saving

### Editable Application Detail Panel
- Complete rewrite of `application-detail.tsx` with 3 tabs: **Details | Activity | Admin**
- **Full applications** now show ALL JSONB sections: primary guarantor, entity info, ownership structure, additional guarantors, background answers, financial statement, experience, SREO owned/sold, subject properties, scope of work, third-party contacts, documents, signatures
- **Pre-qual** now shows entity info, assets, guarantors array, additional comments
- **Quick apps** show all fields organized into sections
- Every section is inline-editable via `EditableSection`/`EditableArraySection` with section-level Save/Cancel
- **Activity tab** shows vertical timeline with user attribution, timestamps, and expandable old/new value diffs
- **Admin tab** has status selector, admin notes, assigned to, decision, and score fields
- Panel auto-refreshes after edits; list refreshes via `onAppUpdated` callback

### Manual Application Creation
- New `create-application-dialog.tsx` — 2-step modal: pick type (Quick App / Pre-Qual / Full App), then fill required fields
- POST handlers added to quick-applications, preapproval, and full-applications list routes
- "+ New Application" button added to Loans page header
- After creation: switches to correct tab, refreshes list, opens new app detail panel

### Bug Fixes
- **OpenClaw health check** — fixed port from 18789 to 46180 (HTTP web UI, not non-HTTP gateway)
- **Settings page** — now shows "Only Super Admins can manage team members" instead of silently showing "No users found" when auth fails

### New Files
- `src/lib/db/audit.ts`
- `src/app/api/admin/activity-logs/route.ts`
- `src/app/api/admin/quick-applications/[id]/route.ts`
- `src/app/api/admin/full-applications/[id]/route.ts`
- `src/app/api/admin/preapproval/route.ts`
- `src/components/operations/editable-section.tsx`
- `src/components/operations/create-application-dialog.tsx`
- `src/components/ui/tabs.tsx`
- `src/components/ui/dialog.tsx`

### Decisions Made
- Section-level saves (not whole-form) — faster, less error-prone, cleaner audit trail
- SSN/EIN: show masked in view, blank input in edit, skip update if unchanged, encrypt new values
- Agent names chosen to be distinct from Atlas agents (Atlas, Kit, Scout, Sage, Flash, Maven)
- Inspire as orchestrator/"Chief of Staff" — visually elevated, commands all other agents

---

## 2026-03-15 (Session 2) — Cron Jobs, Handoff Docs, Email Fixes

**Built by:** Todd + Claude Code

### Scheduled Tasks (Cron Jobs)
- New `cron_job_runs` database table tracks execution history
- 4 cron jobs running via system crontab, secured with `x-cron-secret` header:
  - **Token Cleanup** (hourly) — deletes expired magic link tokens and admin sessions
  - **Pipeline Summary** (daily 7am ET) — emails daily KPI summary to todd@usdvcapital.com
  - **Health Check** (every 5 min) — monitors Inspire app, database, and OpenClaw gateway; sends alert email if anything is down
  - **Analytics Snapshot** (daily midnight ET) — captures daily KPI snapshot for historical trend analysis
- Updated **Agents page** — now split into "AI Agents" (OpenClaw) and "Scheduled Tasks" sections
- Scheduled Tasks cards show: description, schedule, last run time, duration, status (green/red)
- Recent Runs log shows last 20 cron executions with status badges

### Documentation
- **HANDOFF.md** — complete technical handoff for Evan (architecture, schema, APIs, infrastructure, gotchas)
- **EXECUTIVE-SUMMARY.md** — maps Apex/Atlas/Inspire vision to implementation status, 90-day sprint plan, revenue targets
- **DEVELOPMENT-LOG.md** — daily progress log for collaboration (this file)

### Email Fixes
- Phone corrected across all templates: `(833) 990-USDV` → `(888) 599-USDV`
- Removed "Reply to this email" (system emails, not monitored)
- Added `underwriting@usdvcapital.com` as contact in all footers
- Updated `replyTo` headers to `underwriting@usdvcapital.com`

### Route Rename
- `/borrowers` → `/loans` with 308 redirect for old bookmarks
- Updated middleware, sidebar nav, CLAUDE.md

### Decisions Made
- Cron jobs on Agents tab (not separate tab) — groups all automation together
- `DEVELOPMENT-LOG.md` not `CHANGELOG.md` — avoids conflicts with tool conventions
- Dev log updated per-session (not via cron) — only gets entries when actual work happens

---

## 2026-03-15 (Session 1) — Dashboard Restructure, Loans Tab, Magic Link Auth

**Built by:** Todd + Claude Code

### Operations Dashboard
- Restructured dashboard as high-level business overview (summary cards at top, KPI cards below)
- Moved all detailed charts to the new **Loans** tab (renamed from "Borrowers")
- Loans page now has 4 tabs: **Analytics** (pipeline funnel, 8 charts), Pre-Approvals, Quick Apps, Full Apps
- Pipeline funnel cards fixed: grid layout for alignment, percentages labeled "% of quick apps"
- Added recharts dependency for data visualization
- Created `/api/admin/analytics` endpoint — computes KPIs, distributions, trends, pipeline metrics from raw data
- Route renamed: `/borrowers` → `/loans` with 308 redirect for old URLs
- Investors tab hidden from sidebar (managed on Replit for now)

### Borrower Experience
- **Magic link authentication** for my-applications page (no passwords)
  - POST `/api/borrower/auth/magic-link` — sends login link (15-min expiry, single use)
  - GET `/api/borrower/auth/verify` — validates token, creates 7-day session
  - Anti-enumeration: always returns success even if email not found
- **Structured address fields** in quick app — Address 1, Address 2, City, State (locked), Zip (5-digit validation)
- **Prequal prefill mapping** — experience level and credit score now correctly map between quick app and prequal formats
- **Cross-linking** — prequals auto-link back to their source quick app via `linkedPrequalId`
- **Application detail panel** — now shows optional fields (entity, address, rehab budget, monthly rent, linked apps)
- **Confirmation page** — borrower sees all submitted data including optional fields

### Email Fixes
- Phone number corrected: `(833) 990-USDV` → `(888) 599-USDV` across all templates
- Removed "Reply to this email" messaging (system emails, not monitored)
- Added `underwriting@usdvcapital.com` as contact email in all footers
- Added `replyTo: underwriting@usdvcapital.com` header
- Added plain text version to quick app confirmation (reduces spam classification)
- Added specific subject line: "Application Received — Fix & Flip in FL"

### Decisions Made
- `/loans` not `/borrowers` — matches business terminology
- Magic links over passwords for borrowers — simpler, no password reset flow needed
- Investors tab hidden for now — managed on Replit until migrated
- Dashboard is executive overview only — detailed analytics live on the Loans page

---

## 2026-03-14 — Unified Platform Foundation

**Built by:** Todd + Claude Code

### Multi-Subdomain Architecture
- Created `src/middleware.ts` — hostname-based routing (borrow/inspire/partner subdomains)
- `borrow.usdvcapital.com` → borrower pages only
- `inspire.usdvcapital.com` → operations pages only
- `partner.usdvcapital.com` → stub "Coming Soon"
- `localhost` → all routes (dev mode)

### Operations Dashboard
- Created `src/app/(operations)/layout.tsx` — sidebar nav with auth guard
- Built pages: Dashboard, Borrowers, Partners (stub), Agents, Pipeline (stub), Settings, Login
- Extracted `ApplicationDetail` component for reuse
- Theme selector with 9 oklch themes

### Auth Upgrade
- Replaced SHA-256 hashing with bcrypt
- Cross-subdomain cookies (`domain: '.usdvcapital.com'` in production)
- Role-based access control in `getAuthUser()`
- User management: create/edit/delete admin users
- Team invitation emails with credentials

### OpenClaw Integration
- Created `src/lib/openclaw.ts` — gateway health check + agent status
- Agents page shows gateway connectivity

### Cloudflare Tunnel
- Repointed `inspire.usdvcapital.com` from OpenClaw (port 3000) to Inspire (port 3001)
- Added `borrow.usdvcapital.com` to tunnel config

---

## 2026-03-13 — Database Integration + Deployment

**Built by:** Todd + Claude Code

### Supabase + Drizzle ORM
- Replaced all in-memory Maps with persistent PostgreSQL
- Schema: 7 tables (quick_applications, preapproval_applications, full_applications, borrower_leads, admin_users, admin_sessions, activity_logs)
- Connection via postgres.js with `prepare: false` (required for Supabase transaction pooler)
- All 17 API routes converted

### Deployment
- PM2 process on port 3001
- Nginx reverse proxy on port 80
- Cloudflare tunnel for inspire.usdvcapital.com
- Vercel connected to GitHub repo (auto-deploy on push)

---

## 2026-03-13 — Replit Migration (Phases A-G)

**Built by:** Todd + Claude Code

### Phase A: Foundation
- Next.js 16 project setup, Tailwind CSS v4, shadcn/ui base-nova
- Theme system (9 themes, oklch color space)
- Route groups: (public) and (internal)
- Shared libs: constants, scoring, email, encryption, utils

### Phase B: Landing Page
- 7 components: HeroSection, TrustBadges, GuaranteeSection, PainPoints, ProcessSteps, LoanProducts, LoanCalculator

### Phase C: Quick Apply (`/apply`)
- 7-step Typeform-style wizard with framer-motion animations
- Auto-scoring on submission

### Phase D: Pre-Qualification (`/prequal`)
- 7-step progressive wizard with react-hook-form + zod
- localStorage auto-save
- Scoring engine (0-100 score, auto-decision)

### Phase E: Full Application (`/application`)
- Multi-section wizard, 3 loan tracks (Fix & Flip/Bridge, Ground-Up, DSCR)
- 13 sections, auto-save, certification/e-signature

### Phase F: Admin Dashboard
- Login gate, 3-tab management, status management, admin notes

### Phase G: Schedule Call + My Applications
- Roam.com calendar embed
- Email-based application lookup
