# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Start development server (localhost:3000)
npm run build    # Production build
npm run lint     # Run ESLint (flat config: next/core-web-vitals + next/typescript)
npm start        # Start production server
```

There is no test suite configured yet.

## Architecture

**Stack:** Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS v4 + shadcn/ui (base-nova style) + Supabase + Drizzle ORM

**Path alias:** `@/*` → `./src/*`

### Unified Platform — Hostname Routing

One codebase serves multiple subdomains via `src/middleware.ts`:
- `borrow.usdvcapital.com` → borrower-facing pages (landing, /apply, /prequal, etc.)
- `inspire.usdvcapital.com` → operations dashboard (/dashboard, /loans, /agents, etc.)
- `partner.usdvcapital.com` → partner portal (stub)
- `localhost` → dev mode (all routes accessible)

Each platform restricts paths to whitelisted routes; unauthorized paths redirect to the platform default. Legacy redirects: `/admin*` and `/borrowers*` → `/loans` (308).

### Route Groups

- `src/app/(public)/` — Borrower-facing pages. Layout forces `data-theme="usdv-capital"` and restores user theme on unmount.
- `src/app/(operations)/` — Operations dashboard. Layout checks `/api/admin/session` on mount and redirects unauthenticated users to `/login`. Includes sidebar nav, theme selector, and logout.
- `src/app/api/` — API routes
  - `/api/admin/*` — Admin auth, session, application management
  - `/api/v1/*` — Versioned API (agents/status, applications, partners)
  - `/api/admin/pipeline/*` — Pipeline Kanban (deals grouped by stage, stage transitions, sync)
  - `/api/admin/tasks/*` — Task CRUD per deal
  - `/api/quick-apply`, `/api/preapproval`, `/api/full-application` — Borrower APIs

### Shared Libraries (`src/lib/`)

- `constants` — Lending states, loan ranges, enums, pipeline stages, task categories
- `scoring.ts` — `scoreApplication(data: ScoringInput): ScoringResult`. Input expects nested objects: `loanDetails`, `propertyInfo`, `assets`, `guarantors`. Result has `.score` (not `.totalScore`).
- `email.ts` — Resend SDK. Requires `RESEND_API_KEY_BORROW` env var.
- `encryption.ts` — SSN/EIN encryption at rest (required for PII).
- `openclaw.ts` — Gateway integration at `http://localhost:18789`. Health check and agent status endpoints.
- `db/schema.ts` — Drizzle schema (15 tables: quickApplications, preapprovalApplications, fullApplications, borrowerLeads, adminUsers, adminSessions, borrowerSessions, activityLogs, cronJobRuns, documents, uploadTokens, checklistItems, checklistRequests, deals, tasks)
- `db/index.ts` — postgres.js driver with `prepare: false` for Supabase transaction pooler
- `db/admin-auth.ts` — `getAuthUser(request, allowedRoles?)` helper for API route auth

## Key Patterns

**Component variants** use `class-variance-authority` (CVA) + `@base-ui/react` primitives. See `src/components/ui/button.tsx` as the reference implementation.

**base-ui differences from Radix:**
- Button has NO `asChild` prop — use `buttonVariants()` + `<Link>` instead
- Select `onValueChange` receives `string | null` — guard with `(v) => v && handler(v)`
- Slider `onValueChange` receives `number | readonly number[]` — use `Array.isArray(v) ? v[0] : v`
- Checkbox uses `checked`/`onCheckedChange` from `@base-ui/react/checkbox`

**Tailwind v4:** No `tailwind.config.ts`. All theming is defined inline via `@theme` in `src/app/globals.css` using oklch color space. 9 themes selected via `data-theme` attribute on `<html>`. Add new shadcn components with `npx shadcn add <component>`.

**Two auth systems:**
- **Admin:** bcrypt passwords → `adminUsers` + `adminSessions` tables. Cross-subdomain cookies (`domain: '.usdvcapital.com'` in production). Session stored in `admin_session` httpOnly cookie. Default admin seeded on first request.
- **Borrower:** Magic link tokens → `borrowerSessions` table (token-based, single-use, expiring).

**Forms:** `react-hook-form` + `zod` + `@hookform/resolvers`. Custom Form components in `src/components/ui/form.tsx`. Zod v4 uses `{ message: "..." }` not `{ required_error: "..." }` for enums.

**Database:** Push schema with `DIRECT_URL=... npx drizzle-kit push`. Config in `drizzle.config.ts` uses `DIRECT_URL` (bypasses transaction pooler for DDL).

## Environment Variables

- `DATABASE_URL` — Supabase PostgreSQL connection string (pooler)
- `DIRECT_URL` — Direct Supabase connection (for Drizzle migrations, bypasses pooler)
- `RESEND_API_KEY_BORROW` — Resend email API key

## Domain Rules

- 42 lending states (not 50). Loan range $150K–$10M.
- SSN/EIN must be encrypted at rest (use `src/lib/encryption.ts`).
