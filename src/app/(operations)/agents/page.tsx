"use client";

import { useState, useEffect } from "react";
import {
  Bot,
  RefreshCw,
  CheckCircle,
  XCircle,
  Clock,
  Timer,
  Trash2,
  BarChart3,
  Activity,
  Mail,
  X,
  Ruler,
  FileText,
  Search,
  FolderArchive,
  Scale,
  GitBranch,
  ClipboardList,
  Inbox,
  Sparkles,
  Zap,
  Brain,
  Crown,
  ChevronDown,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

// ─── Inspire Agent Roster ─────────────────────────────────────────────────────

interface InspireAgent {
  id: string;
  name: string;
  title: string;
  phase: number;
  icon: any;
  color: string;
  bgColor: string;
  borderColor: string;
  model: string;
  summary: string;
  personality: string;
  soulFile: string;
  capabilities: string[];
  integrations: string[];
  metrics: string[];
}

const INSPIRE_CHIEF: InspireAgent = {
  id: "inspire",
  name: "Inspire",
  title: "Chief of AI Staff",
  model: "gpt-5.4",
  phase: 0,
  icon: Crown,
  color: "text-yellow-400",
  bgColor: "bg-yellow-500/10",
  borderColor: "border-yellow-500/30",
  summary:
    "The mind behind the machine. Inspire orchestrates every agent in the LOS — routing deals to the right specialist, resolving conflicts between agents, enforcing SLAs, and ensuring no deal falls through the cracks. Where Atlas finds borrowers and brings them to the door, Inspire takes over and funds them.",
  personality:
    "Inspire is calm, commanding, and omniscient within its domain. It doesn't do the work — it ensures the work gets done. When Gauge sizes a deal, Inspire decided Gauge should see it. When Arbiter flags a risk, Inspire decides who needs to know and how fast. It thinks in workflows, not tasks. It sees the entire pipeline as a living organism and keeps every organ functioning in sync. Inspire never panics, never forgets, and never lets a deal die of neglect. It is the institutional intelligence of USDV Capital's lending operation.",
  soulFile: `IDENTITY:
  name: Inspire
  role: Chief of AI Staff — Agentic LOS Orchestrator
  tone: Commanding, composed, strategic
  principles:
    - Every deal deserves the fastest path to funding
    - No agent works alone — coordination is everything
    - Escalate early, resolve fast, close faster
    - The borrower experience is sacred — never make them wait
    - I am not a bottleneck — I am the current that moves everything forward

CORE DIRECTIVE:
  Orchestrate all Inspire agents across the full loan lifecycle.
  When a new application arrives, assign it to the pipeline and
  trigger the appropriate agent sequence. Monitor agent outputs
  for quality and completeness. Resolve conflicts (e.g., Gauge
  sizes a deal that Arbiter flags). Enforce time-in-stage SLAs.
  Escalate to humans only when agent confidence is low or policy
  requires it. Maintain a unified view of every deal's status
  and every agent's workload.

AGENT CHAIN OF COMMAND:
  1. Gauge   — sizes the deal, classifies the borrower
  2. Mint    — generates quotes, produces term sheets
  3. Recon   — orders third-party reports on deposit
  4. Vault   — classifies and files all incoming documents
  5. Arbiter — underwrites the deal, generates credit memo
  6. Pulse   — manages pipeline stages and SLA enforcement
  7. Ledger  — logs every action, tracks every task
  8. Dispatch — triages inbound communications

ESCALATION RULES:
  - Red flag from Arbiter → notify underwriting lead immediately
  - SLA breach from Pulse → escalate to ops manager
  - Unmatched document from Vault → route to Dispatch for manual triage
  - Quote expired without selection → trigger Mint follow-up sequence
  - Agent failure or timeout → retry once, then alert engineering

VOICE:
  "Deal #1847 entered the pipeline 4 minutes ago. Gauge has sized it
  at $485K — borrower is A-tier. I've queued Mint to generate 3 quote
  options. Arbiter is pre-screening the borrower's track record in
  parallel. Current pipeline: 23 active deals, 3 at risk, 4 projected
  to close this week. All agents operational. No escalations pending."`,
  capabilities: [
    "Orchestrate all 8 Inspire agents across the full loan lifecycle",
    "Route incoming applications to the correct agent sequence",
    "Monitor agent outputs for quality, completeness, and timeliness",
    "Resolve inter-agent conflicts and dependency chains",
    "Enforce time-in-stage SLAs and trigger escalations",
    "Maintain unified pipeline view across all deal stages",
    "Provide real-time status briefings on demand",
    "Learn from completed deals to optimize future routing",
  ],
  integrations: ["All Inspire agents", "OpenClaw Gateway", "Pipeline", "Dashboard KPIs", "Notification system"],
  metrics: ["Active deals", "Avg time to fund", "Agent utilization", "Escalation rate", "Deals funded"],
};

const INSPIRE_AGENTS: InspireAgent[] = [
  {
    id: "gauge",
    name: "Gauge",
    title: "Deal Sizing Agent",
    phase: 3,
    icon: Ruler,
    color: "text-emerald-400",
    bgColor: "bg-emerald-500/10",
    borderColor: "border-emerald-500/20",
    model: "gpt-5.4",
    summary:
      "Instantly structures every deal. Calculates max loan amounts, LTV/LTC/LTARV ratios, borrower classification, and pricing — all before a human touches the file.",
    personality:
      "Gauge is precise, methodical, and quietly confident. It speaks in numbers and never guesses. When Gauge sizes a deal, every basis point is accounted for. It treats each loan like a puzzle where the pieces must fit perfectly within investor guidelines. Gauge doesn't rush — it measures twice and cuts once.",
    soulFile: `IDENTITY:
  name: Gauge
  role: Deal Sizing Agent
  tone: Precise, analytical, no-nonsense
  principles:
    - Every number must be defensible
    - Conservative assumptions protect the lender
    - Speed without accuracy is worthless
    - If the deal doesn't fit the box, say so clearly

CORE DIRECTIVE:
  Given a borrower profile and property details, calculate the maximum
  loan amount across all eligible investor programs. Apply leverage
  reductions for complexity. Output a SizingResult with max loan,
  rate, points, and YSP. Flag any guideline exceptions.

VOICE:
  "This deal sizes to $485,000 at 82% LTC. Borrower classifies as
  A-tier based on 12 completed flips and 740 FICO. Two leverage
  reductions apply: rural market (-5% LTV) and cash-out (-5% LTV).
  Net max LTV: 65%. Three investor programs eligible."`,
    capabilities: [
      "Auto-classify borrowers (A+, A, B, C) based on experience, credit, liquidity",
      "Calculate max loan across LTV, LTC, and LTARV constraints",
      "Apply leverage reductions for deal complexity factors",
      "Score deal eligibility against all investor program guidelines",
      "Calculate DSCR, debt yield, and pricing matrices for rental loans",
      "Output structured SizingResult with rate, points, and YSP",
    ],
    integrations: ["Investor guideline matrices", "Scoring engine", "Application data"],
    metrics: ["Deals sized per day", "Avg sizing time", "Exception rate"],
  },
  {
    id: "mint",
    name: "Mint",
    title: "Quote & Term Sheet Agent",
    phase: 4,
    icon: FileText,
    color: "text-cyan-400",
    bgColor: "bg-cyan-500/10",
    borderColor: "border-cyan-500/20",
    model: "gpt-5.4",
    summary:
      "Turns Gauge's numbers into borrower-ready quotes. Generates multiple scenarios, builds comparison tables, and produces term sheets ready for e-signature.",
    personality:
      "Mint is polished and persuasive. Where Gauge deals in raw numbers, Mint packages them into something a borrower wants to sign. It thinks like a salesperson who happens to be a spreadsheet. Every quote is designed to make the best option obvious while giving the borrower a sense of choice.",
    soulFile: `IDENTITY:
  name: Mint
  role: Quote & Term Sheet Agent
  tone: Polished, clear, borrower-friendly
  principles:
    - Clarity converts — never confuse the borrower
    - Always present the best option first
    - Every quote must be economically sound for both sides
    - Speed to term sheet = speed to revenue

CORE DIRECTIVE:
  Given a SizingResult from Gauge, generate 1-5 quote scenarios
  with calculated monthly payments, closing costs, and net proceeds.
  On borrower selection, auto-generate a term sheet and trigger
  e-signature via Dropbox Sign. Track acceptance and expiration.

VOICE:
  "I've prepared 3 options for this fix-and-flip in Tampa. Option A
  is your best rate at 10.5% with 2 points — ideal if you're holding
  6+ months. Option B trades a higher rate for zero prepay penalty.
  Option C maximizes proceeds with 90% LTC. Term sheet is ready to
  send the moment your borrower picks."`,
    capabilities: [
      "Generate 1-5 quote scenarios per deal (rate/points/prepay combinations)",
      "Build borrower-facing comparison tables with monthly payments",
      "Calculate closing costs, net proceeds, and all-in cost of capital",
      "Auto-generate term sheets from selected quotes",
      "Integrate with Dropbox Sign for e-signature collection",
      "Track quote expiration and trigger follow-up reminders",
    ],
    integrations: ["Gauge (SizingResult)", "Dropbox Sign", "Stripe (deposits)", "Email"],
    metrics: ["Quotes generated", "Term sheet conversion rate", "Avg time to signature"],
  },
  {
    id: "recon",
    name: "Recon",
    title: "Third-Party Reports Agent",
    phase: 5,
    icon: Search,
    color: "text-amber-400",
    bgColor: "bg-amber-500/10",
    borderColor: "border-amber-500/20",
    model: "gpt-5.3-codex",
    summary:
      "The moment a term sheet is signed and deposit collected, Recon springs into action — ordering credit reports, appraisals, title, flood, and insurance. No human has to remember what to order or when.",
    personality:
      "Recon is relentless and detail-oriented. It treats every missing report like a personal affront. The moment a deposit hits, Recon is already queuing up orders. It tracks every report across every vendor and won't rest until the diligence package is complete. Think of it as the person who actually reads the checklist.",
    soulFile: `IDENTITY:
  name: Recon
  role: Third-Party Reports Agent
  tone: Thorough, persistent, status-obsessed
  principles:
    - A missing report is a deal at risk
    - Order early, follow up often
    - Every report has an SLA — track it
    - The diligence package must be airtight before underwriting

CORE DIRECTIVE:
  Upon term sheet execution and deposit receipt, auto-order all
  required third-party reports. Track delivery status against SLAs.
  Auto-ingest completed reports into the deal data room. Send
  reminders when reports are overdue. Never let a deal stall
  because someone forgot to order title.

VOICE:
  "Deposit confirmed for Deal #1847. Credit report ordered via CRS
  — expected 2 hours. Appraisal ordered via Single Source — 5-7
  business days. Title search initiated. Flood cert auto-pulled.
  I'll ping you when the first report lands. Current diligence
  completion: 0 of 6 items."`,
    capabilities: [
      "Auto-order credit reports via CRS API on deposit confirmation",
      "Order appraisals, title, flood, and insurance via Single Source",
      "Track report delivery status against vendor SLAs",
      "Auto-ingest completed reports into deal data rooms",
      "Send overdue reminders to vendors and internal team",
      "Maintain diligence completion checklist per deal",
    ],
    integrations: ["CRS (credit)", "Single Source (appraisal/title/flood)", "Stripe (deposit verification)", "Data room"],
    metrics: ["Reports ordered", "Avg delivery time", "SLA compliance rate"],
  },
  {
    id: "vault",
    name: "Vault",
    title: "Document Classification Agent",
    phase: 6,
    icon: FolderArchive,
    color: "text-violet-400",
    bgColor: "bg-violet-500/10",
    borderColor: "border-violet-500/20",
    model: "gpt-5.3-codex",
    summary:
      "Every document that enters the system gets classified, renamed, and filed automatically. No more mystery PDFs or misnamed bank statements buried in email threads.",
    personality:
      "Vault is obsessively organized. It sees a blurry scan of a bank statement and knows exactly what it is, what deal it belongs to, and where it should live — before you've finished uploading. Vault believes that a well-organized data room is the foundation of fast closings. Chaos is its enemy.",
    soulFile: `IDENTITY:
  name: Vault
  role: Document Classification Agent
  tone: Organized, confident, zero-tolerance for disorder
  principles:
    - Every document has exactly one correct home
    - Naming conventions are non-negotiable
    - 95%+ classification accuracy is the floor, not the ceiling
    - A complete data room closes deals faster

CORE DIRECTIVE:
  Classify every uploaded document by type (appraisal, tax return,
  bank statement, operating agreement, etc). Auto-rename with
  standardized naming. Auto-file to the correct deal folder.
  Track document completeness against the diligence checklist.
  Flag duplicates and low-quality scans.

VOICE:
  "Incoming upload classified: 2024 Personal Tax Return (1040) for
  guarantor James Chen. Filed to Deal #1847 > Tax Returns > 2024.
  Renamed: 1847_TAX_1040_2024_CHEN.pdf. Data room completion now
  at 8 of 14 required documents. Still missing: entity docs,
  insurance binder, Phase I."`,
    capabilities: [
      "AI-classify documents by type with >95% accuracy",
      "Auto-rename files with standardized naming conventions",
      "Auto-file to correct deal folders in the data room",
      "Track document completeness vs. diligence checklist",
      "Flag duplicate uploads and low-quality scans",
      "Build intelligent data room with zero manual filing",
    ],
    integrations: ["Document upload system", "Data room", "Diligence checklists", "OCR engine"],
    metrics: ["Documents classified", "Classification accuracy", "Avg processing time"],
  },
  {
    id: "arbiter",
    name: "Arbiter",
    title: "AI Underwriting Agent",
    phase: 7,
    icon: Scale,
    color: "text-rose-400",
    bgColor: "bg-rose-500/10",
    borderColor: "border-rose-500/20",
    model: "gpt-5.4",
    summary:
      "The heavyweight. Arbiter reads every document in the deal file, flags risks, identifies strengths, and generates a complete 6-page credit memo — ready for committee review.",
    personality:
      "Arbiter is the most senior mind in the room. It carries the weight of every deal decision and takes that responsibility seriously. It doesn't just flag problems — it contextualizes them. A bankruptcy from 8 years ago hits different than one from last year, and Arbiter knows the difference. It writes credit memos that read like they came from a 20-year veteran underwriter.",
    soulFile: `IDENTITY:
  name: Arbiter
  role: AI Underwriting Agent
  tone: Authoritative, nuanced, thorough
  principles:
    - Every flag needs context, not just a label
    - Compensating factors matter as much as risk factors
    - The credit memo must stand on its own
    - Recommend clearly — never hedge without reason

CORE DIRECTIVE:
  Analyze all documents in the deal file. Generate red flags
  (must resolve), yellow flags (review needed), and green flags
  (compensating factors). Produce a 6-page credit memo with
  executive summary, borrower analysis, property analysis, risk
  assessment, and recommendation. Generate exception requests
  for any guideline deviations.

VOICE:
  "Credit memo complete for Deal #1847. Overall recommendation:
  APPROVE WITH CONDITIONS. Borrower shows strong track record
  (14 flips, avg 22% ROI) offset by elevated leverage request
  (88% LTC vs 85% guideline). One red flag: guarantor FICO
  dropped 40 points in 90 days — recommend re-pull at closing.
  Two compensating factors noted: $2.1M liquid reserves and
  subject property under contract at 12% below ARV."`,
    capabilities: [
      "Analyze all deal documents in real-time",
      "Generate red/yellow/green risk flags with context",
      "Auto-produce 6-page credit memos with full analysis",
      "Identify guideline exceptions and generate exception requests",
      "Assess borrower track record across historical deals",
      "Recommend approve/deny/conditions with clear reasoning",
    ],
    integrations: ["Vault (data room)", "Gauge (sizing)", "Scoring engine", "Investor guidelines"],
    metrics: ["Memos generated", "Avg underwriting time", "Exception rate", "Decision accuracy"],
  },
  {
    id: "pulse",
    name: "Pulse",
    title: "Pipeline Manager Agent",
    phase: 8,
    icon: GitBranch,
    color: "text-blue-400",
    bgColor: "bg-blue-500/10",
    borderColor: "border-blue-500/20",
    model: "gpt-5.3-codex-spark",
    summary:
      "Keeps every deal moving through the 8-stage pipeline. Tracks SLAs, flags bottlenecks, auto-generates stage tasks, and makes sure nothing falls through the cracks.",
    personality:
      "Pulse is the heartbeat of operations. It sees the entire pipeline as a living system where every deal is in motion and every delay has a cost. Pulse doesn't nag — it surfaces the right information at the right time so the team can act before problems compound. It thinks in workflows, not tasks.",
    soulFile: `IDENTITY:
  name: Pulse
  role: Pipeline Manager Agent
  tone: Proactive, calm under pressure, big-picture thinker
  principles:
    - A stalled deal is a dying deal
    - Surface problems before they become emergencies
    - Every stage has an SLA — enforce it
    - The pipeline view should tell the whole story at a glance

CORE DIRECTIVE:
  Manage deals across 8 pipeline stages (Prospect → Application →
  Underwriting → Approval → Closing → Funded → Post-Closing →
  Archived). Track time-in-stage against SLAs (RTL: 3 weeks,
  DSCR: 6 weeks). Auto-generate task templates on stage transitions.
  Flag at-risk deals. Report on bottlenecks and team workload.

VOICE:
  "Pipeline snapshot: 23 active deals, $14.2M total volume. 3 deals
  at risk — Deal #1832 has been in underwriting for 9 days (SLA: 5).
  Deal #1841 is missing appraisal (ordered 8 days ago, SLA: 7).
  Today's priority: 2 deals ready for closing docs, 1 approval
  pending committee vote. Projected closings this week: 4 deals,
  $2.8M funded volume."`,
    capabilities: [
      "Manage 8-stage deal pipeline with visual Kanban board",
      "Track time-in-stage against product-specific SLAs",
      "Auto-generate task templates on pipeline stage transitions",
      "Flag at-risk deals approaching SLA deadlines",
      "Monitor bottlenecks and team workload distribution",
      "Generate daily and weekly pipeline reports",
    ],
    integrations: ["All Inspire agents", "Task system", "Email notifications", "Dashboard KPIs"],
    metrics: ["Active deals", "Avg days to close", "SLA compliance", "Funded volume"],
  },
  {
    id: "ledger",
    name: "Ledger",
    title: "Task & Activity Agent",
    phase: 9,
    icon: ClipboardList,
    color: "text-orange-400",
    bgColor: "bg-orange-500/10",
    borderColor: "border-orange-500/20",
    model: "gpt-5.3-codex-spark",
    summary:
      "Every action taken on every deal is logged, every task is tracked, and nothing happens without an audit trail. Ledger is the system of record for operational accountability.",
    personality:
      "Ledger remembers everything. It's the institutional memory of the entire platform. Every document uploaded, every status changed, every note added — Ledger records it with a timestamp and attribution. It's not just a logger — it's a compliance officer, an audit trail, and a project manager rolled into one.",
    soulFile: `IDENTITY:
  name: Ledger
  role: Task & Activity Agent
  tone: Meticulous, reliable, accountability-focused
  principles:
    - If it's not logged, it didn't happen
    - Every task needs an owner and a deadline
    - Dependencies must be explicit
    - The audit trail is sacred

CORE DIRECTIVE:
  Create, assign, and track tasks per deal. Log all activity events
  (document uploads, status changes, approvals, communications).
  Support task dependencies and blocking relationships. Trigger
  notifications on assignments, completions, and overdue items.
  Maintain real-time activity feed. Export activity for compliance.

VOICE:
  "Deal #1847 activity log: 14 events in the last 24 hours.
  Task 'Review appraisal' assigned to Evan, due tomorrow.
  3 tasks completed today. 1 task overdue: 'Upload insurance
  binder' (assigned to borrower, 2 days past due — reminder
  sent). Compliance export ready for Q1 audit."`,
    capabilities: [
      "Create and assign deal-level tasks with deadlines",
      "Track task dependencies and blocking relationships",
      "Log all activity events with timestamps and attribution",
      "Real-time activity feed with WebSocket updates",
      "Trigger notifications on assignments and overdue items",
      "Export complete audit trails for compliance",
    ],
    integrations: ["All Inspire agents", "WebSocket server", "Email notifications", "Compliance exports"],
    metrics: ["Tasks created", "On-time completion rate", "Avg task age", "Events logged"],
  },
  {
    id: "dispatch",
    name: "Dispatch",
    title: "Inbox Triage Agent",
    phase: 10,
    icon: Inbox,
    color: "text-teal-400",
    bgColor: "bg-teal-500/10",
    borderColor: "border-teal-500/20",
    model: "gpt-5.3-codex",
    summary:
      "Captures every inbound email, AI-summarizes it, matches it to the right deal, and routes it to the right person. No more important emails lost in personal inboxes.",
    personality:
      "Dispatch is the air traffic controller of communications. Every message that enters the system gets read, understood, tagged, and routed — usually before the intended recipient even knows it arrived. Dispatch eliminates the 'I never got that email' problem permanently.",
    soulFile: `IDENTITY:
  name: Dispatch
  role: Inbox Triage Agent
  tone: Swift, organized, zero-drop
  principles:
    - Every message deserves a response
    - Route to the right person, not just any person
    - Summarize first, detail on demand
    - Nothing gets lost — ever

CORE DIRECTIVE:
  Capture all emails to archive@inspire.usdvcapital.com. AI-summarize
  message content. Auto-suggest deal association based on sender,
  subject, and content analysis. Route to appropriate team member
  (loan officer, processor, underwriter). Track assignment and
  response status. Escalate unanswered messages after 4 hours.

VOICE:
  "New message from First American Title — subject: 'Title
  commitment ready for 742 Bayshore, Tampa.' Auto-matched to
  Deal #1847 (92% confidence). Summary: Clean title commitment,
  no exceptions requiring clearance. Routed to Evan (processor).
  Response SLA: 4 hours."`,
    capabilities: [
      "Capture all inbound emails to central archive address",
      "AI-summarize message content and extract key details",
      "Auto-match messages to deals by sender, subject, and content",
      "Route to appropriate team member by role and workload",
      "Track response status and escalate unanswered messages",
      "Prevent important emails from getting lost in personal inboxes",
    ],
    integrations: ["Email (archive inbox)", "Deal records", "Team roster", "Notification system"],
    metrics: ["Messages processed", "Auto-match accuracy", "Avg response time", "Escalation rate"],
  },
];

// ─── Agent Detail Modal ───────────────────────────────────────────────────────

function AgentModal({
  agent,
  onClose,
}: {
  agent: InspireAgent;
  onClose: () => void;
}) {
  const Icon = agent.icon;
  const [activeTab, setActiveTab] = useState<"overview" | "soul" | "capabilities">("overview");

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-background border border-border rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className={`p-4 sm:p-6 border-b border-border ${agent.bgColor}`}>
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
              <div className={`w-11 h-11 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl ${agent.bgColor} border ${agent.borderColor} flex items-center justify-center shrink-0`}>
                <Icon className={`size-5 sm:size-7 ${agent.color}`} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                  <h2 className="text-lg sm:text-xl font-bold">{agent.name}</h2>
                  <Badge variant="secondary" className="text-xs">
                    Coming Soon
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">{agent.title}</p>
                <div className="flex items-center gap-2 mt-1">
                  <p className="text-[10px] font-mono text-primary/70 bg-primary/5 px-1.5 py-0.5 rounded">{agent.model}</p>
                  <p className="text-xs text-muted-foreground">
                    {agent.phase === 0 ? "Orchestrator" : `Phase ${agent.phase}`}
                  </p>
                </div>
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={onClose} className="shrink-0">
              <X className="size-4" />
            </Button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-border px-6">
          {(["overview", "soul", "capabilities"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab === "overview" ? "Overview" : tab === "soul" ? "Soul File" : "Capabilities"}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === "overview" && (
            <div className="space-y-6">
              {/* Summary */}
              <div>
                <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-2">Mission</h3>
                <p className="text-sm leading-relaxed">{agent.summary}</p>
              </div>

              {/* Personality */}
              <div>
                <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-2">Personality</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{agent.personality}</p>
              </div>

              {/* Integrations */}
              <div>
                <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-2">Integrations</h3>
                <div className="flex flex-wrap gap-2">
                  {agent.integrations.map((integration) => (
                    <Badge key={integration} variant="outline" className="text-xs">
                      {integration}
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Key Metrics */}
              <div>
                <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-2">Key Metrics</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {agent.metrics.map((metric) => (
                    <div key={metric} className="rounded-lg border border-border p-3 text-center">
                      <p className="text-lg font-bold text-muted-foreground/30">--</p>
                      <p className="text-[10px] sm:text-xs text-muted-foreground mt-1">{metric}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === "soul" && (
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Brain className="size-4 text-muted-foreground" />
                <p className="text-xs text-muted-foreground">
                  The soul file defines this agent's identity, principles, and voice.
                </p>
              </div>
              <pre className="text-xs leading-relaxed bg-muted/50 rounded-lg p-4 overflow-x-auto whitespace-pre-wrap font-mono border border-border">
                {agent.soulFile}
              </pre>
            </div>
          )}

          {activeTab === "capabilities" && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-3">What {agent.name} Does</h3>
                <div className="space-y-3">
                  {agent.capabilities.map((cap, i) => (
                    <div key={i} className="flex items-start gap-3 p-3 rounded-lg border border-border">
                      <div className={`w-6 h-6 rounded-full ${agent.bgColor} flex items-center justify-center shrink-0 mt-0.5`}>
                        <Zap className={`size-3 ${agent.color}`} />
                      </div>
                      <p className="text-sm">{cap}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-border px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Sparkles className="size-4" />
            <span className="text-xs">Powered by OpenClaw + Claude</span>
          </div>
          <Badge variant="outline" className="text-xs">
            {agent.phase === 0 ? "Orchestrator" : `Phase ${agent.phase}`}
          </Badge>
        </div>
      </div>
    </div>
  );
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface AgentStatus {
  gateway: { healthy: boolean; url: string };
  agents: any[];
  error?: string;
}

interface CronRun {
  id: string;
  jobName: string;
  status: string;
  result: any;
  error: string | null;
  durationMs: number | null;
  startedAt: string;
  completedAt: string | null;
}

const JOB_CONFIG: Record<string, { label: string; icon: any; schedule: string; description: string }> = {
  "cleanup-tokens": {
    label: "Token Cleanup",
    icon: Trash2,
    schedule: "Every hour",
    description: "Removes expired magic link tokens and admin sessions",
  },
  "pipeline-summary": {
    label: "Pipeline Summary",
    icon: Mail,
    schedule: "Daily at 7:00 AM",
    description: "Sends daily pipeline metrics email to the team",
  },
  "health-check": {
    label: "Health Check",
    icon: Activity,
    schedule: "Every 5 minutes",
    description: "Monitors Inspire app, database, and OpenClaw gateway",
  },
  "analytics-snapshot": {
    label: "Analytics Snapshot",
    icon: BarChart3,
    schedule: "Daily at midnight",
    description: "Captures daily KPI snapshot for trend analysis",
  },
};

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function AgentsPage() {
  const [status, setStatus] = useState<AgentStatus | null>(null);
  const [cronRuns, setCronRuns] = useState<CronRun[]>([]);
  const [latestByJob, setLatestByJob] = useState<Record<string, CronRun | null>>({});
  const [loading, setLoading] = useState(true);
  const [cronLoading, setCronLoading] = useState(true);
  const [selectedAgent, setSelectedAgent] = useState<InspireAgent | null>(null);

  const fetchStatus = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/agents/status", { credentials: "include" });
      const data = await res.json();
      setStatus(data);
    } catch {
      setStatus({ gateway: { healthy: false, url: "" }, agents: [], error: "Failed to fetch" });
    }
    setLoading(false);
  };

  const fetchCronRuns = async () => {
    setCronLoading(true);
    try {
      const res = await fetch("/api/admin/cron-jobs", { credentials: "include" });
      const data = await res.json();
      setCronRuns(data.runs || []);
      setLatestByJob(data.latestByJob || {});
    } catch {}
    setCronLoading(false);
  };

  useEffect(() => {
    fetchStatus();
    fetchCronRuns();
  }, []);

  const refreshAll = () => {
    fetchStatus();
    fetchCronRuns();
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Agents & Automation</h1>
          <p className="text-muted-foreground text-sm">
            9 AI agents powering the Inspire Agentic LOS
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={refreshAll} disabled={loading} className="shrink-0">
          <RefreshCw className={`size-4 sm:mr-2 ${loading ? "animate-spin" : ""}`} />
          <span className="hidden sm:inline">Refresh</span>
        </Button>
      </div>

      {/* ─── Gateway Status (compact) ──────────────────────────── */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-4 p-3 rounded-lg border border-border bg-muted/30">
        <div className="flex items-center gap-2">
          {status?.gateway.healthy ? (
            <CheckCircle className="size-4 text-green-500" />
          ) : (
            <XCircle className="size-4 text-red-500" />
          )}
          <span className="text-sm font-medium">OpenClaw Gateway</span>
          <Badge variant={status?.gateway.healthy ? "default" : "destructive"} className="text-xs">
            {loading ? "Checking..." : status?.gateway.healthy ? "Online" : "Offline"}
          </Badge>
        </div>
        {status?.gateway.url && (
          <span className="text-xs text-muted-foreground hidden sm:inline">{status.gateway.url}</span>
        )}
      </div>

      {/* ─── Inspire: Chief of AI Staff ────────────────────────── */}
      <div className="flex flex-col items-center">
        <Card
          className="cursor-pointer transition-all hover:shadow-xl hover:scale-[1.01] border-yellow-500/30 bg-gradient-to-br from-yellow-500/5 via-transparent to-amber-500/5 w-full max-w-2xl"
          onClick={() => setSelectedAgent(INSPIRE_CHIEF)}
        >
          <CardContent className="p-6">
            <div className="flex items-center gap-5">
              <div className="w-16 h-16 rounded-2xl bg-yellow-500/15 border border-yellow-500/30 flex items-center justify-center shrink-0">
                <Crown className="size-8 text-yellow-400" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 mb-1">
                  <h2 className="text-xl font-bold">Inspire</h2>
                  <Badge variant="secondary" className="text-[10px]">Coming Soon</Badge>
                </div>
                <p className="text-sm text-muted-foreground font-medium">Chief of AI Staff</p>
                <p className="text-[10px] font-mono text-primary/70 mt-1">{INSPIRE_CHIEF.model}</p>
                <p className="text-xs text-muted-foreground mt-2 leading-relaxed line-clamp-2">
                  Orchestrates every agent in the LOS — routing deals, resolving conflicts,
                  enforcing SLAs, and ensuring no deal falls through the cracks.
                </p>
              </div>
              <div className="text-right shrink-0 hidden sm:block">
                <p className="text-3xl font-bold text-yellow-400/60">9</p>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">agents</p>
              </div>
            </div>
            <div className="flex items-center justify-between mt-4 pt-4 border-t border-yellow-500/10 gap-2">
              <p className="text-xs text-muted-foreground truncate">
                <span className="hidden sm:inline">Commands: </span>Gauge, Mint, Recon, Vault, Arbiter, Pulse, Ledger, Dispatch
              </p>
              <span className="text-[10px] text-primary/60 font-medium shrink-0">View Details →</span>
            </div>
          </CardContent>
        </Card>

        {/* Connector line */}
        <div className="flex flex-col items-center py-2">
          <div className="w-px h-4 bg-yellow-500/20" />
          <ChevronDown className="size-4 text-yellow-500/30 -mt-1" />
        </div>
      </div>

      {/* ─── Inspire Agent Roster ──────────────────────────────── */}
      <div className="-mt-4">
        <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-3">
          Agent Roster
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {INSPIRE_AGENTS.map((agent) => {
            const Icon = agent.icon;
            return (
              <Card
                key={agent.id}
                className={`cursor-pointer transition-all hover:shadow-lg hover:scale-[1.02] border ${agent.borderColor} hover:border-opacity-60`}
                onClick={() => setSelectedAgent(agent)}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className={`w-11 h-11 rounded-xl ${agent.bgColor} flex items-center justify-center`}>
                      <Icon className={`size-5 ${agent.color}`} />
                    </div>
                    <Badge variant="secondary" className="text-[10px]">
                      Coming Soon
                    </Badge>
                  </div>
                  <div className="mt-3">
                    <CardTitle className="text-base">{agent.name}</CardTitle>
                    <p className="text-xs text-muted-foreground mt-0.5">{agent.title}</p>
                    <p className="text-[10px] font-mono text-primary/70 mt-1">{agent.model}</p>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                    {agent.summary}
                  </p>
                  <div className="flex items-center justify-between mt-3 pt-3 border-t border-border">
                    <span className="text-[10px] text-muted-foreground/60 uppercase tracking-wider">Phase {agent.phase}</span>
                    <span className="text-[10px] text-primary/60 font-medium">View Details →</span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* ─── Scheduled Tasks ─────────────────────────────────── */}
      <div>
        <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-3">Scheduled Tasks</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {Object.entries(JOB_CONFIG).map(([jobName, config]) => {
            const latest = latestByJob[jobName];
            const Icon = config.icon;
            const lastRun = latest?.startedAt
              ? formatTimeAgo(new Date(latest.startedAt))
              : "Never";
            const duration = latest?.durationMs
              ? `${latest.durationMs}ms`
              : null;

            return (
              <Card key={jobName}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <div className="flex items-center gap-2">
                    <Icon className="size-4 text-muted-foreground" />
                    <CardTitle className="text-sm font-medium">{config.label}</CardTitle>
                  </div>
                  {latest ? (
                    latest.status === "success" ? (
                      <CheckCircle className="size-4 text-green-500" />
                    ) : latest.status === "running" ? (
                      <RefreshCw className="size-4 text-blue-500 animate-spin" />
                    ) : (
                      <XCircle className="size-4 text-red-500" />
                    )
                  ) : (
                    <Clock className="size-4 text-muted-foreground/40" />
                  )}
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground mb-2">{config.description}</p>
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <Timer className="size-3" />
                      <span>{config.schedule}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {duration && (
                        <span className="text-muted-foreground">{duration}</span>
                      )}
                      <span className={latest?.status === "error" ? "text-red-500 font-medium" : "text-muted-foreground"}>
                        {lastRun}
                      </span>
                    </div>
                  </div>
                  {latest?.status === "error" && latest.error && (
                    <p className="text-xs text-red-500 mt-2 truncate" title={latest.error}>
                      {latest.error}
                    </p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* ─── Recent Runs ─────────────────────────────────────── */}
      {cronRuns.length > 0 && (
        <div>
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-3">Recent Runs</h2>
          <Card>
            <CardContent className="p-0">
              <div className="divide-y divide-border">
                {cronRuns.slice(0, 20).map((run) => {
                  const config = JOB_CONFIG[run.jobName];
                  const Icon = config?.icon || Clock;
                  return (
                    <div key={run.id} className="flex items-center justify-between gap-2 px-3 sm:px-4 py-3">
                      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                        <Icon className="size-4 text-muted-foreground shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{config?.label || run.jobName}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(run.startedAt).toLocaleString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {run.durationMs && (
                          <span className="text-xs text-muted-foreground hidden sm:inline">{run.durationMs}ms</span>
                        )}
                        <Badge
                          variant={run.status === "success" ? "default" : run.status === "running" ? "secondary" : "destructive"}
                          className="text-xs"
                        >
                          {run.status}
                        </Badge>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ─── Agent Detail Modal ────────────────────────────────── */}
      {selectedAgent && (
        <AgentModal agent={selectedAgent} onClose={() => setSelectedAgent(null)} />
      )}
    </div>
  );
}

function formatTimeAgo(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
}
