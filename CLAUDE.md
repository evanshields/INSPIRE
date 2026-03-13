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
- `src/app/` — Next.js App Router pages and layouts
- `src/components/ui/` — shadcn/ui components (added via `npx shadcn add <component>`)
- `src/lib/utils.ts` — `cn()` utility for merging Tailwind classes

## Key Patterns

**Component variants** use `class-variance-authority` (CVA) + `@base-ui/react` primitives. See [src/components/ui/button.tsx](src/components/ui/button.tsx) as the reference implementation.

**Theming:** CSS custom properties in [src/app/globals.css](src/app/globals.css) using oklch color space. Light/dark mode is handled via `@media (prefers-color-scheme: dark)` with CSS variable overrides.

**Forms:** Use `react-hook-form` + `zod` + `@hookform/resolvers` for form state and validation.

**Backend:** Supabase is installed but not yet wired up. NextAuth is installed but not yet configured — both will need environment variables (`.env.local`) before use.
