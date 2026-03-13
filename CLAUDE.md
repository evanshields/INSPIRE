# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Start development server (localhost:3000)
npm run build    # Production build
npm run lint     # Run ESLint
npm start        # Start production server
```

There is no test suite configured yet.

## Architecture

**Stack:** Next.js 16 (App Router) + TypeScript + Tailwind CSS v4 + shadcn/ui (base-nova style) + Supabase + NextAuth

**Path alias:** `@/*` → `./src/*`

**Structure:**
- `src/app/(public)/` — Borrower-facing pages (landing, /apply, /prequal, /application, /schedule-call, /my-applications)
- `src/app/(internal)/` — Internal team pages (/admin dashboard)
- `src/app/api/` — API routes (quick-apply, preapproval, full-application, admin, my-applications)
- `src/components/borrow/` — Borrower page components (HeroSection, LoanCalculator, etc.)
- `src/components/ui/` — shadcn/ui components (added via `npx shadcn add <component>`)
- `src/lib/` — Shared modules (constants, scoring, email, encryption, utils)

## Key Patterns

**Component variants** use `class-variance-authority` (CVA) + `@base-ui/react` primitives. See [src/components/ui/button.tsx](src/components/ui/button.tsx) as the reference implementation.

**base-ui differences from Radix:**
- Button has NO `asChild` prop — use `buttonVariants()` + `<Link>` instead
- Select `onValueChange` receives `string | null` — guard with `(v) => v && handler(v)`
- Slider `onValueChange` receives `number | readonly number[]` — use `Array.isArray(v) ? v[0] : v`
- Checkbox uses `checked`/`onCheckedChange` from `@base-ui/react/checkbox`

**Theming:** 9 themes using oklch color space. Public layout forces `data-theme="usdv-capital"`. Internal layout uses user's chosen theme.

**Forms:** Use `react-hook-form` + `zod` + `@hookform/resolvers` for form validation. Custom Form components in `src/components/ui/form.tsx`. Zod v4 uses `{ message: "..." }` not `{ required_error: "..." }` for enums.

**Database:** Drizzle ORM + Supabase (PostgreSQL). Schema in `src/lib/db/schema.ts` (7 tables). Connection in `src/lib/db/index.ts` (postgres.js driver, `prepare: false` for transaction pooler). Config in `drizzle.config.ts`. Push schema with `DIRECT_URL=... npx drizzle-kit push`. Shared admin auth helper in `src/lib/db/admin-auth.ts`.

**Scoring:** `src/lib/scoring.ts` — `scoreApplication(data: ScoringInput): ScoringResult`. Input expects nested objects: `loanDetails`, `propertyInfo`, `assets`, `guarantors`. Result has `.score` (not `.totalScore`).

**Email:** `src/lib/email.ts` — Uses Resend SDK. Requires `RESEND_API_KEY_BORROW` env var.

**42 lending states** (not 50). Loan range $150K–$10M. SSN/EIN must be encrypted at rest (use `src/lib/encryption.ts`).
