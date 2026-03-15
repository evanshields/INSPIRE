# INSPIRE — Development Changelog

Updates are listed newest-first. Each entry summarizes what changed, why, and any decisions made.

---

## 2026-03-15 — Dashboard Restructure, Loans Tab, Magic Link Auth, Email Fixes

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
