# INSPIRE Platform — Engineering Handoff

**Last Updated:** March 15, 2026 — [see DEVELOPMENT-LOG.md](DEVELOPMENT-LOG.md) for daily updates
**Author:** Todd (with Claude Code)
**For:** Evan

---

## What Is Inspire?

Inspire is USDV Capital's unified lending operations platform. It's a single Next.js 16 codebase that serves multiple subdomains:

- **borrow.usdvcapital.com** — Borrower-facing: landing page, loan applications (3 tiers), borrower portal
- **inspire.usdvcapital.com** — Internal operations: dashboard, loan pipeline, analytics, agent management
- **partner.usdvcapital.com** — Partner portal (stub, not yet built)

One app, one database, one deploy. Hostname-based middleware routes requests to the right experience.

---

## What Has Been Built

### Phase 1: Replit Migration (completed 2026-03-13)

The original borrower experience was a Replit Express+React app. Everything was migrated to Next.js 16 with App Router:

**Landing Page** (`/`)
- 7 components: HeroSection, TrustBadges, GuaranteeSection, PainPoints, ProcessSteps, LoanProducts, LoanCalculator
- Responsive, theme-aware, optimized for conversion

**Quick Application** (`/apply`) — Tier 1
- 7-step Typeform-style wizard with framer-motion slide animations
- Collects: loan type, state, property value, financing needed, experience, credit score, timeline, contact info
- Optional follow-up fields: entity name, property address (structured: Address 1/2, City, State, Zip), rehab budget, monthly rent
- Auto-scores on submission, sends confirmation email to borrower + notification to team
- Confirmation page shows all submitted data including optional fields

**Pre-Qualification** (`/prequal`) — Tier 2
- 7-step progressive wizard with react-hook-form + zod validation
- Collects: contact info, loan details, property info, entity info, assets, guarantor info (with SSN encryption), review & submit
- localStorage auto-save between sessions
- Prefills from quick app when linked (name, email, phone, experience level, credit score — with format mapping between tiers)
- Auto-scoring engine produces 0-100 score with decision (pre-approved / needs review / outside programs)
- Thank-you page after submission

**Full Application** (`/application`) — Tier 3
- Multi-section wizard with 3 loan tracks (A: Fix & Flip/Bridge, B: Ground-Up Construction, C: DSCR Rental)
- 13 sections: entity, ownership, guarantors, background, financials, experience, properties, scope of work, third-party contacts, documents, certification
- E-signature with certification checkbox
- Can prefill from pre-qualification data

**Schedule Call** (`/schedule-call`)
- Embedded Roam.com calendar widget

**My Applications** (`/my-applications`)
- Magic link authentication (no passwords)
- Borrower enters email → receives magic link → 15-min expiry, single use → creates 7-day session
- Shows all applications across all 3 tiers with status, type badges, loan details
- Quick apps show "Continue to Pre-Qual" link

### Phase 2: Database Integration (completed 2026-03-13)

- Migrated from in-memory Maps to **Supabase PostgreSQL** via **Drizzle ORM**
- 8 database tables (see schema section below)
- All 17+ API routes converted to persistent storage
- postgres.js driver with `prepare: false` (required for Supabase transaction pooler)

### Phase 3: Unified Platform (completed 2026-03-14)

**Hostname Middleware** (`src/middleware.ts`)
- Routes by `Host` header to borrower vs operations experience
- Whitelists paths per subdomain — unauthorized paths redirect
- `localhost` allows all routes for development
- Legacy redirects: `/admin` → `/loans`, `/borrowers` → `/loans`

**Operations Layout** (`src/app/(operations)/layout.tsx`)
- Sidebar navigation with auth guard
- Checks `/api/admin/session` on mount, redirects to `/login` if not authenticated
- Theme selector (9 themes, oklch color space)
- User info + logout in sidebar footer
- Mobile-responsive with hamburger menu

**Admin Auth**
- Custom bcrypt auth (not NextAuth — it's in package.json but unused)
- Cross-subdomain cookies (`domain: '.usdvcapital.com'` in production)
- Default admin auto-seeds on first login attempt if no admin exists
- Role-based access control (`admin` / `superadmin`)
- User management: create/edit/delete admin users, change passwords

**Operations Pages:**

| Page | Route | Status |
|------|-------|--------|
| Dashboard | `/dashboard` | Built — high-level business overview |
| Loans | `/loans` | Built — analytics + 3 application tabs |
| Partners | `/partners` | Stub — "Coming Soon" |
| Agents | `/agents` | Built — OpenClaw gateway health check |
| Pipeline | `/pipeline` | Stub — "Coming Soon" |
| Settings | `/settings` | Built — password change, user info, theme |
| Login | `/login` | Built — email/password auth |

### Phase 4: Borrower Experience Improvements (completed 2026-03-15)

- **Magic link auth** for borrower portal (no passwords, anti-enumeration pattern)
- **Structured address fields** in quick app (Address 1, Address 2, City, State, Zip)
- **Prequal prefill mapping** — experience level (`"3-5"` → `"3-5 projects"`) and credit score range (`"720-739"` → `"700-739"`)
- **Cross-linking** — quick apps auto-link to prequals via `linkedPrequalId`
- **Email improvements** — replyTo header, plain text version, specific subject line (reduces spam classification)
- **Application detail panel** — shows optional fields, borrower profile, linked applications

### Phase 5: Operations Dashboard & Analytics (completed 2026-03-15)

**Dashboard** (`/dashboard`)
- Summary cards at top: Loans (app counts, pre-approved, needs review, avg score), Partners (coming soon), Agents (OpenClaw status)
- KPI cards: Total Loan Volume, Avg Loan Size, Today's Applications, Conversion Rate

**Loans Analytics Tab** (`/loans` → Analytics)
- Pipeline funnel: Quick Apps → Pre-Qual → Pre-Approved → Full Apps (with % of quick apps labels)
- Applications over time (30-day area chart)
- Loan types (donut chart with legend)
- Loan volume by type (horizontal bar chart)
- Geographic distribution (bar chart by state)
- Credit score distribution (bar chart)
- Borrower experience distribution (bar chart)
- Closing timeline (donut chart)
- All charts use recharts, theme-aware colors

**Loans Application Tabs** (`/loans` → Pre-Approvals / Quick Apps / Full Apps)
- Searchable, filterable data tables
- Status badges with color coding
- Click-to-view detail panel (slide-in drawer)
- Status management for pre-approvals (draft → submitted → contacted → in progress → approved/denied)
- Admin notes on pre-approvals

**Analytics API** (`/api/admin/analytics`)
- Computes all metrics from raw application data
- KPIs: volumes, averages, conversion rates, decision breakdowns
- Distributions: loan type, state, credit score, experience, timeline, volume by type
- Trends: 30-day daily application counts
- Pipeline: stage-by-stage funnel data

---

## Architecture

### Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript (strict mode) |
| Styling | Tailwind CSS v4 + oklch themes |
| UI Components | shadcn/ui (base-nova style) + @base-ui/react |
| Forms | react-hook-form + zod v4 |
| Database | Supabase PostgreSQL |
| ORM | Drizzle ORM + postgres.js |
| Charts | recharts |
| Animation | framer-motion |
| Email | Resend SDK |
| Icons | lucide-react |
| Auth | Custom (bcrypt + httpOnly cookies) |
| Hosting | VPS (PM2 + Nginx) + Cloudflare Tunnel |
| CI/CD | Vercel (auto-deploy on push to main) |
| Repo | github.com/USDVCapital/Inspire |

### Directory Structure

```
src/
├── app/
│   ├── (public)/           # Borrower-facing pages
│   │   ├── layout.tsx      # Forces usdv-capital theme
│   │   ├── page.tsx        # Landing page (/)
│   │   ├── apply/          # Quick application (/apply)
│   │   ├── prequal/        # Pre-qualification (/prequal, /prequal/thank-you)
│   │   ├── application/    # Full application (/application)
│   │   ├── schedule-call/  # Roam.com embed (/schedule-call)
│   │   └── my-applications/# Borrower portal (/my-applications)
│   │
│   ├── (operations)/       # Internal team pages
│   │   ├── layout.tsx      # Sidebar + auth guard
│   │   ├── dashboard/      # Business overview (/dashboard)
│   │   ├── loans/          # Pipeline + analytics (/loans)
│   │   ├── partners/       # Stub (/partners)
│   │   ├── investors/      # Stub (/investors) — hidden from nav
│   │   ├── agents/         # OpenClaw status (/agents)
│   │   ├── pipeline/       # Stub (/pipeline)
│   │   ├── settings/       # User settings (/settings)
│   │   └── login/          # Admin login (/login)
│   │
│   ├── api/
│   │   ├── quick-apply/    # Tier 1 CRUD
│   │   ├── preapproval/    # Tier 2 CRUD
│   │   ├── full-application/# Tier 3 CRUD
│   │   ├── my-applications/# Borrower app listing
│   │   ├── borrower/auth/  # Magic link auth (magic-link, verify, session, logout)
│   │   ├── admin/          # Team auth + app management + analytics
│   │   └── v1/             # Versioned API (agents/status, applications, partners)
│   │
│   ├── layout.tsx          # Root layout (fonts, CSS)
│   └── globals.css         # Tailwind + theme variables
│
├── components/
│   ├── ui/                 # shadcn/ui components (button, card, input, select, table, etc.)
│   ├── borrow/             # Landing page components (Hero, LoanCalculator, etc.)
│   ├── operations/         # Operations components (ApplicationDetail)
│   ├── theme-provider.tsx  # Theme context provider
│   └── theme-selector.tsx  # Theme switcher dropdown
│
└── lib/
    ├── db/
    │   ├── index.ts        # Drizzle client (postgres.js, prepare: false)
    │   ├── schema.ts       # 8 table definitions
    │   └── admin-auth.ts   # getAuthUser() helper
    ├── scoring.ts          # Auto-scoring engine (0-100)
    ├── encryption.ts       # AES-256-GCM for SSN/EIN
    ├── email.ts            # Resend email templates
    ├── constants.ts        # Loan types, states, credit ranges
    ├── openclaw.ts         # OpenClaw gateway client
    └── utils.ts            # cn() class merge utility
```

### Database Schema (8 tables)

| Table | ID Format | Purpose |
|-------|-----------|---------|
| `quick_applications` | QA-XXXXXXXX | Tier 1: 1-minute quick apps |
| `preapproval_applications` | USDV-XXXXXXXX | Tier 2: detailed pre-qualification |
| `full_applications` | USDV-FA-XXXXXXXX | Tier 3: comprehensive application |
| `borrower_leads` | LEAD-XXXXXXXX | Legacy lead capture |
| `admin_users` | UUID | Team user accounts |
| `admin_sessions` | VARCHAR | Admin auth sessions (24hr TTL) |
| `borrower_sessions` | UUID | Magic link sessions (15min token, 7-day session) |
| `activity_logs` | UUID | Audit trail for application changes |

Cross-linking: `quick_applications.linkedPrequalId` → `preapproval_applications.id`, `quick_applications.linkedFullAppId` → `full_applications.id`

### Scoring Engine

`scoreApplication()` in `src/lib/scoring.ts` produces a 0-100 score:

- Loan amount in range ($150K-$10M): up to 20 pts
- LTV ratio (≤80% ideal): up to 20 pts
- Liquid assets (≥10% of loan): up to 20 pts
- Credit score (780+ best): up to 20 pts
- Experience (6+ projects best): up to 20 pts
- DSCR bonus (rental loans, ≥1.25): up to 10 pts

**Decisions:** ≥70 = pre-approved, 40-69 = needs review, <40 = outside programs

### Authentication

**Admin (team):**
1. POST `/api/admin/auth` with email + password
2. bcrypt verification → 24hr session token in `admin_session` cookie
3. `getAuthUser(request)` validates on every admin API call

**Borrower:**
1. POST `/api/borrower/auth/magic-link` with email
2. 32-byte random token stored in DB, 15-min expiry
3. Email with link to `/api/borrower/auth/verify?token=...`
4. Verification creates 7-day session in `borrower_session` cookie
5. Anti-enumeration: always returns success even if email not found

Both use cross-subdomain cookies (`domain: '.usdvcapital.com'`) in production.

---

## Infrastructure

### VPS (Production)

```
PM2          → runs `npm start` as "inspire" process on port 3001
Nginx        → reverse proxy on port 80 → localhost:3001 (preserves Host header)
Cloudflare   → tunnel routes borrow.usdvcapital.com + inspire.usdvcapital.com → localhost:3001
```

**Key paths:**
- App: `/var/www/inspire/`
- Tunnel config: `/etc/cloudflared/config.yml`
- Nginx config: `/etc/nginx/sites-available/inspire`
- Env vars: `/var/www/inspire/.env.local`

**Common commands:**
```bash
pm2 restart inspire        # Restart after deploy
pm2 logs inspire           # View logs
npm run build && pm2 restart inspire  # Rebuild + restart
DIRECT_URL=... npx drizzle-kit push   # Push schema changes to Supabase
```

### Vercel (CI/CD)

- Connected to `USDVCapital/Inspire` on GitHub
- Auto-deploys on push to `main`
- Preview URLs generated for PRs
- Pro plan team account

### Environment Variables

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | Supabase pooler connection (runtime) |
| `DIRECT_URL` | Supabase direct connection (migrations only) |
| `RESEND_API_KEY` | All-access Resend key (admin emails) |
| `RESEND_API_KEY_BORROW` | Domain-scoped Resend key (borrower emails from borrow.usdvcapital.com) |
| `ENCRYPTION_KEY` | 32-byte hex for AES-256-GCM (SSN/EIN) |
| `FROM_EMAIL` | Sender address (notifications@borrow.usdvcapital.com) |
| `NOTIFICATION_EMAIL` | Admin notification recipient |
| `OPENCLAW_GATEWAY_URL` | OpenClaw agent gateway (http://localhost:18789) |
| `NODE_ENV` | production / development |

---

## Important Patterns & Gotchas

### base-ui/react (NOT Radix)

This project uses `@base-ui/react`, not Radix UI. Key differences:

- **Button** has NO `asChild` prop — use `buttonVariants()` + `<Link>` instead
- **Select** `onValueChange` returns `string | null` — always guard: `(v) => v && handler(v)`
- **Slider** `onValueChange` returns `number | readonly number[]` — use `Array.isArray(v) ? v[0] : v`
- **Checkbox** uses `checked`/`onCheckedChange` from `@base-ui/react/checkbox`

### Zod v4

Uses `{ message: "..." }` not `{ required_error: "..." }` for enums.

### Supabase Connection

The transaction pooler requires `prepare: false` in the postgres.js config. Removing this will cause prepared statement errors.

### Theme System

9 themes defined in `globals.css` using oklch color space. Public pages force `data-theme="usdv-capital"`. Operations pages use the user's selected theme.

### 42 Lending States

USDV Capital lends in 42 states (not 50). The list is in `src/lib/constants.ts`.

### next-auth

It's in `package.json` but **not actively used**. All auth is custom. Can be removed eventually.

---

## What's Left To Build

### High Priority

- [ ] **Replace default admin credentials** — `admin@usdvcapital.com` / current password needs to be changed or the auto-seed logic removed
- [ ] **SSN/EIN encryption wiring** — `src/lib/encryption.ts` exists but not all API routes encrypt/decrypt SSN/EIN fields on write/read
- [ ] **File upload for Full Application** — documents section in Tier 3 app has fields for files but no upload endpoint or storage (likely Supabase Storage)
- [ ] **Returning borrower flow** — Todd wants to think through the UX for borrowers who come back to continue or start new applications
- [ ] **Branch protection on `main`** — force PR workflow for collaboration

### Medium Priority

- [ ] **Partners page** — broker and referral partner management (currently stub)
- [ ] **Pipeline page** — visual loan pipeline/kanban view (currently stub)
- [ ] **OpenClaw agent integration** — deeper integration with agentic LOS beyond health checks
- [ ] **Activity logs UI** — `activity_logs` table exists but no UI to view audit trail
- [ ] **Loan detail editor** — admin view to edit/manage individual loans (was in Replit, not yet ported)
- [ ] **Email templates** — more transactional emails (status change notifications, pre-approval letters, etc.)

### Lower Priority

- [ ] **Investors page** — currently managed on Replit, hidden from Inspire sidebar
- [ ] **DNS cutover** — usdvcapital.com nameservers to Cloudflare (partially done)
- [ ] **OpenClaw device pairing** — `docker exec -it openclaw-inspire-openclaw-1 openclaw pair`
- [ ] **Add Evan's SSH key to VPS**
- [ ] **Remove unused dependencies** (next-auth, @supabase/supabase-js)
- [ ] **Test suite** — no tests exist yet

### Agentic LOS (inspire-agentic-los/)

There are PRDs in `/var/www/inspire/inspire-agentic-los/` for an AI-powered loan origination system using OpenClaw agents. This is the next major initiative — automating underwriting, document review, and borrower communication through AI agents. The `/agents` page in operations is the starting point for this integration.

---

## Git History (Key Commits)

```
8445bb1 feat: restructure operations — rename Borrowers to Loans, add analytics tab, magic link auth
4ad52b9 feat: Inspire unified platform — Foundation Phase
c733961 feat: deploy borrower UI updates, product assets, strategy docs, and agentic LOS PRDs
e36b458 feat: integrate Drizzle ORM + Supabase, replace all in-memory Maps
eeaa8c5 feat: port borrower experience from Replit to Next.js (Phases A-G)
c90985b Remove duplicate reference docs from root
cba45ca Add reference docs from Evan's repo
7651d87 feat: initial commit
```

---

## Quick Start for Development

```bash
# Clone
git clone git@github.com:USDVCapital/Inspire.git
cd Inspire

# Install
npm install

# Set up env (copy from VPS /var/www/inspire/.env.local)
cp .env.example .env.local  # or create manually with vars listed above

# Run dev server (all routes accessible on localhost)
npm run dev

# Build for production
npm run build
npm start
```

The middleware allows all routes on `localhost`, so you can access both borrower pages (`/apply`, `/prequal`) and operations pages (`/dashboard`, `/loans`) from the same dev server.
