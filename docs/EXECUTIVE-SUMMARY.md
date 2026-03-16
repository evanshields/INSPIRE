# USDV Capital — Executive Technology Summary

**Last Updated:** March 16, 2026 (Session 6) — [see DEVELOPMENT-LOG.md](DEVELOPMENT-LOG.md) for detailed session notes
**For:** Evan (CIO/COO), Todd (CEO/Founder)

---

## The Big Picture

USDV Capital is building an **end-to-end agentic lending platform** — three interconnected systems that find borrowers, engage them, and close loans with minimal human involvement. The goal: 25-50 funded loans/month from a 4-person team + AI agents.

```
┌──────────────┐      ┌──────────────┐      ┌──────────────┐
│    APEX       │      │    ATLAS      │      │   INSPIRE     │
│   (Find)      │ ──── │   (Engage)    │ ──── │   (Fund)      │
│              │      │              │      │              │
│ 35K+ leads   │      │ 5 AI agents  │      │ 10-phase LOS │
│ scored & ICP │      │ email/LinkedIn│      │ AI underwrite│
│ entity mapped│      │ CRM sync     │      │ auto-close   │
└──────────────┘      └──────────────┘      └──────────────┘
     VPS 1                 VPS 1              Vercel + VPS 2
     Built ✅              Built ✅          Building 🔨
```

---

## What's Built — Inspire Progress by PRD Phase

Built across 6 sessions (March 13-16, 2026). ~10,000 lines of production code.

| Phase | Name | Status | What's Done |
|-------|------|--------|-------------|
| 1-2 | **Intake + Full Application** | ✅ Complete | 3-tier app flow (Quick→PreQual→Full), auto-scoring, magic link auth, prefill across tiers, submitted app lockdown, My Applications portal |
| 3 | **Deal Sizing** | ✅ Complete | Borrower classification (A+/A/B/C), leverage matrices for all 4 loan types, LTV/LTC/LTARV calculator, DSCR calc with PITIA, eligibility checks |
| 4 | **Quoting** | ❌ Not Started | Need pricing engine (Section 11), quote generation, term sheet e-sign (Dropbox Sign), deposit collection (Stripe) |
| 5 | **Third-Party Reports** | ❌ Not Started | Manual process only — need CRS credit report API, Single Source for appraisals/title/flood |
| 6 | **Diligence / Documents** | ✅ Complete | Google Drive integration, auto-classification (60+ doc types), checklist workflow (borrower + internal items), upload tokens, email doc requests |
| 7 | **AI Analysis + Credit Memo** | ❌ Not Started | No automated red/yellow/green flagging, no credit memo generation |
| 8 | **Pipeline + Closing** | ✅ Complete | 8-stage Kanban board, drag-and-drop, deal cards with SLA tracking, filters, stage history, auto-wire from app submission |
| 9 | **Tasks & Activity** | ✅ Complete | Per-deal task management, 6 categories, 4 priorities, due dates, overdue detection, full activity audit trail |
| 10 | **Inbox** | ❌ Not Started | No central communication hub |

**Summary: 6 of 10 phases built. Remaining: Quoting (4), Reports (5), AI Analysis (7), Inbox (10).**

---

## Live URLs & Access

| URL | What It Serves | Hosted On |
|-----|---------------|-----------|
| **inspire.usdvcapital.com** | Operations dashboard (login required) | Vercel |
| **borrow.usdvcapital.com** | Borrower-facing portal (public) | Vercel |
| **upload.usdvcapital.com** | Document upload links (token-based) | Vercel |
| **inspire-tawny.vercel.app** | Vercel default URL | Vercel |
| **VPS2 (187.124.155.175)** | Dev environment + OpenClaw AI agents | Hostinger VPS |

### Key Operations Pages

| Page | URL Path | What It Does |
|------|----------|-------------|
| Dashboard | `/dashboard` | Executive KPI overview |
| Loans | `/loans` | Analytics, app management (Quick/PreQual/Full tabs), detail panels |
| Loan Detail | `/loans/[id]` | Full-page 8-tab view: Overview, Borrower, Property, Deal Sizing, Scope, Experience, Admin, Activity |
| New Application | `/loans/new` | Guided multi-step wizard for creating apps |
| Pipeline | `/pipeline` | Kanban board — drag deals between stages, task management |
| Agents | `/agents` | AI agent roster (9 agents) + scheduled tasks (4 cron jobs) |
| Settings | `/settings` | User management, team invitations |

### Key Borrower Pages

| Page | URL Path | What It Does |
|------|----------|-------------|
| Landing | `/` | Marketing page with loan calculator |
| Quick Apply | `/apply` | 7-step Typeform-style wizard |
| Pre-Qualification | `/prequal` | 7-step detailed pre-qual form |
| Full Application | `/application` | Multi-section full app with document uploads |
| My Applications | `/my-applications` | Magic link auth, resume drafts, upload docs |
| Schedule Call | `/schedule-call` | Roam.com calendar embed |

---

## Technology Stack

| Layer | Technology | Notes |
|-------|-----------|-------|
| Framework | Next.js 16 (App Router) + React 19 + TypeScript | Single codebase, hostname-based routing |
| Styling | Tailwind CSS v4 + shadcn/ui (base-nova) | 9 themes, oklch color space |
| Database | Supabase PostgreSQL + Drizzle ORM | 15 tables, `drizzle-kit push` for schema changes |
| File Storage | Google Drive (service account) | Auto-folder structure per deal |
| Email | Resend SDK | 5+ templates, branded doc request emails |
| Auth (Admin) | bcrypt + session cookies | Cross-subdomain, role-based |
| Auth (Borrower) | Magic link tokens | Single-use, 15-min expiry |
| Hosting | **Vercel** (production) + VPS2 (dev/AI agents) | DNS cutover completed 2026-03-16 |
| CI/CD | GitHub → Vercel auto-deploy | Preview URLs on every PR |
| AI Agents | OpenClaw on VPS2 (port 18789) | 9 agents configured, GPT-5.x models |
| Source Control | GitHub (USDVCapital-Dev/Inspire) | Branch protection on `main` |

---

## Database Schema (15 Tables)

| Table | Purpose |
|-------|---------|
| `quick_applications` | Tier 1 intake apps |
| `preapproval_applications` | Tier 2 pre-qualification apps |
| `full_applications` | Tier 3 full loan applications |
| `deals` | Unified pipeline records linking all 3 app tiers |
| `tasks` | Per-deal task tracking (title, category, priority, due date, assignee) |
| `documents` | Uploaded document metadata |
| `upload_tokens` | Token-based public upload links |
| `checklist_items` | Document checklist (borrower + internal items per deal) |
| `checklist_requests` | Email document request history |
| `borrower_leads` | Lead capture records |
| `admin_users` | Team member accounts |
| `admin_sessions` | Admin auth sessions |
| `borrower_sessions` | Borrower magic link sessions |
| `activity_logs` | Full audit trail (every edit, status change, promotion, etc.) |
| `cron_job_runs` | Scheduled task execution history |

---

## Development Workflow (NEW as of Session 6)

**This is how we build now. No exceptions.**

1. **Create a feature branch** — `git checkout -b feat/my-feature`
2. **Write code, commit to the branch** — `git add ... && git commit`
3. **Push and open a PR** — `git push -u origin feat/my-feature && gh pr create`
4. **Vercel auto-builds a preview** — click "Preview" link on the PR to test
5. **Get 1 approval** (or bypass in emergencies) — review the "Files changed" tab
6. **Squash and merge** — keeps `main` clean, one commit per PR
7. **Delete the branch** — clean up after merge
8. **Vercel auto-deploys to production** — zero-downtime, no manual build needed

**Why:** Branch protection prevents accidental overwrites. Preview URLs let you test before going live. Vercel handles builds (VPS ran out of memory trying to build).

**Tools on VPS:**
- `gh` CLI — authenticated, use for `gh pr create`, `gh pr list`, etc.
- `vercel` CLI — authenticated, use for `vercel env ls`, domain management, etc.

---

## The 9 AI Agents (OpenClaw)

All running on VPS2 via OpenClaw gateway at `localhost:18789`.

| Agent | Role | Model | Status |
|-------|------|-------|--------|
| **Inspire** | Chief of AI Staff — orchestrates all agents | GPT-5.4 | Configured |
| **Gauge** | Deal Sizing — auto-calculate max loan/LTV/proceeds | GPT-5.4 | Configured |
| **Mint** | Quote & Term Sheet generation | GPT-5.4 | Configured |
| **Recon** | Third-party report ordering | GPT-5.3-codex | Configured |
| **Vault** | Document classification & filing | GPT-5.3-codex | Configured |
| **Arbiter** | AI Underwriting — credit memo, flags | GPT-5.4 | Configured |
| **Pulse** | Pipeline Manager — SLA tracking, alerts | GPT-5.3-codex-spark | Configured |
| **Ledger** | Task & Activity tracking | GPT-5.3-codex-spark | Configured |
| **Dispatch** | Inbox Triage — message routing | GPT-5.3-codex | Configured |

---

## What's NOT Built Yet (Priority Order)

| # | Feature | PRD Phase | Why It Matters | Complexity |
|---|---------|-----------|---------------|------------|
| 1 | **Quote Generation & Term Sheets** | Phase 4 | Can't send borrowers an official quote or lock a rate | Large — Section 11 pricing engine + UI |
| 2 | **Pricing Engine** | Phase 4 | Section 11 of underwriting manual specifies all rate tables | Large — rate matrices, adjustments, points |
| 3 | **E-Signatures (Dropbox Sign)** | Phase 4 | No term sheet signing workflow | Medium — API integration |
| 4 | **Deposit Collection (Stripe)** | Phase 4 | No good-faith deposit capture | Small — Stripe Checkout |
| 5 | **Third-Party Report Ordering** | Phase 5 | Manual process only (no CRS/appraisal API) | Medium — API integrations |
| 6 | **AI Document Analysis & Flagging** | Phase 7 | No automated red/yellow/green flag system | Large — AI + template engine |
| 7 | **Credit Memo Generation** | Phase 7 | Can't produce the underwriting summary needed to fund | Large — document generation |
| 8 | **Inbox / Message Triage** | Phase 10 | No central communication hub | Medium |

---

## Infrastructure Map

| System | Location | Access |
|--------|----------|--------|
| **GitHub** | github.com/USDVCapital-Dev/Inspire | Todd (owner), Evan (collaborator) |
| **Vercel** | vercel.com → usdv-capital team | Todd + Evan |
| **Supabase** | Supabase project (PostgreSQL) | Todd + Evan |
| **VPS2** | Hostinger (187.124.155.175) | SSH via key |
| **Google Drive** | Service account (auto-filing) | Service account key in Vercel env |
| **Cloudflare** | usdvcapital.com DNS | Todd |
| **Resend** | Email delivery | API key in Vercel env |
| **OpenClaw** | VPS2 port 18789 | Local only |

### Environment Variables (Vercel)

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | Supabase PostgreSQL (pooler) |
| `DIRECT_URL` | Supabase direct connection (schema changes) |
| `RESEND_API_KEY_BORROW` | Email sending |
| `ENCRYPTION_KEY` | SSN/EIN encryption |
| `GOOGLE_SERVICE_ACCOUNT_KEY_JSON` | Google Drive access |
| `GOOGLE_DRIVE_ROOT_FOLDER_ID` | Root folder for document filing |

---

## PRD Reference

All PRDs live in the repo at `inspire-agentic-los/`:

| File | Phases | Key Content |
|------|--------|-------------|
| `inspire-phase-1-2-prd.md` | Intake + Full App | Application forms, scoring, auth |
| `inspire-phase-3-4-prd.md` | Deal Sizing + Quoting | Leverage tables, pricing, term sheets |
| `inspire-phase-5-6-prd.md` | Reports + Diligence | Third-party APIs, doc management |
| `inspire-phase-7-prd.md` | AI Analysis + Credit Memo | Document flagging, memo generation |
| `inspire-phase-8-prd.md` | Pipeline + Closing | Kanban stages, closing checklists |
| `inspire-phase-9-prd.md` | Tasks & Activity | Task CRUD, assignments, activity feed |
| `inspire-phase-10-prd.md` | Inbox | Message triage, AI summaries |

The underwriting manual at `docs/reference/USDV_Underwriting_Manual/` contains the business rules that drive deal sizing (Section 10), pricing (Section 11), and document requirements (Section 13).

---

## The Revenue Pipeline

```
APEX finds leads → ATLAS emails/LinkedIn → Borrower clicks "Get Pre-Approved"
                                                    ↓
                                          Quick App (auto-scores) ✅
                                                    ↓
                                          Pre-Qual → Full App ✅
                                                    ↓
                                          Deal Sizing (auto-calculates) ✅
                                                    ↓
                                     Document Collection + Checklist ✅
                                                    ↓
                                     Pipeline Kanban (track + assign) ✅
                                                    ↓
                              ┌─── Quote → Term Sheet → Deposit ❌ (Phase 4)
                              │    Third-Party Reports ❌ (Phase 5)
                              │    AI Underwriting + Credit Memo ❌ (Phase 7)
                              └──→ FUNDED → Revenue
```

**Target volume (90-day sprint):**
- Conservative: 20 loans/month, $80K/month revenue
- Base: 38 loans/month, $150K/month revenue
- Aggressive: 63 loans/month, $250K/month revenue

**Unit economics:**
- Average loan size: $400K
- Revenue per loan: $9,844 (Fix & Flip) to $13,844 (DSCR)
- Target cost per funded loan: <$3,000

---

## Bottom Line

**What exists:** A functional loan origination system covering intake through pipeline management. Borrowers can apply, upload documents, and track status. The ops team can review applications, size deals, manage checklists, track deals on a Kanban board, and assign tasks. 6 of 10 PRD phases are built.

**What's next:** Phase 4 (Quoting + Pricing) is the critical gap — it's what turns an application into a deal with real numbers. After that, Phase 5 (Reports) and Phase 7 (AI Analysis) complete the underwriting workflow.

**The bet:** Can we prove that Apex + Atlas + Inspire generates ≥10 funded loans/month at <$3K cost per loan within 90 days? If yes, we have a scalable lending operation. If yes at 25+ loans/month, we have a category-defining fintech.
