# Session Handoffs

Full handoff summaries from each build session. Newest first. These are designed to be pasted into a new Claude Code conversation to resume work seamlessly.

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
