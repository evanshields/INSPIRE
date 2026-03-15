"use client";

import { useState, useEffect } from "react";
import {
  DollarSign,
  BarChart3,
  Zap,
  Target,
  Users,
  Handshake,
  RefreshCw,
  Loader2,
  Landmark,
  TrendingUp,
  FileText,
  Crown,
  Ruler,
  FileText as FileTextIcon,
  Search,
  FolderArchive,
  Scale,
  GitBranch,
  ClipboardList,
  Inbox,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

function formatCurrency(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  return `$${n}`;
}

function formatNumber(n: number): string {
  return n.toLocaleString("en-US");
}

export default function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/analytics", { credentials: "include" });
      const json = await res.json();
      setData(json);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const { kpis } = data;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-heading font-semibold text-foreground tracking-tight">
            Inspire
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Real-time operations across the USDV Capital lending platform
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchData} disabled={loading} className="self-start sm:self-auto">
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {/* ─── Summary Cards: Loans, Partners, Agents ──────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <Landmark className="w-4 h-4 text-blue-500" />
              <CardTitle className="text-sm font-medium">Loans</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Quick Applications</span>
                <span className="font-semibold text-foreground">{kpis.totalQuickApps}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Pre-Qualifications</span>
                <span className="font-semibold text-foreground">{kpis.totalPreApprovals}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Full Applications</span>
                <span className="font-semibold text-foreground">{kpis.totalFullApps}</span>
              </div>
              <div className="flex justify-between border-t border-border pt-2">
                <span className="text-muted-foreground">Pre-Approved</span>
                <span className="font-semibold text-green-500">{kpis.preApproved}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Needs Review</span>
                <span className="font-semibold text-amber-500">{kpis.needsReview}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Avg Pre-Qual Score</span>
                <span className="font-semibold text-foreground">{kpis.avgScore || "—"}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <Handshake className="w-4 h-4 text-amber-500" />
              <CardTitle className="text-sm font-medium">Partners</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center justify-center h-32 text-center">
              <Handshake className="w-8 h-8 text-muted-foreground/30 mb-2" />
              <p className="text-sm text-muted-foreground">Partner network coming soon</p>
              <p className="text-xs text-muted-foreground/60 mt-1">Broker and referral partner management</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <Crown className="w-4 h-4 text-yellow-500" />
              <CardTitle className="text-sm font-medium">Agents</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-2 pb-2 border-b border-border">
                <Crown className="w-3.5 h-3.5 text-yellow-400" />
                <span className="font-medium text-foreground">Inspire</span>
                <span className="text-[10px] text-muted-foreground/60 ml-auto">Chief of Staff</span>
                <span className="text-[9px] font-mono text-primary/60">gpt-5.4</span>
              </div>
              {[
                { icon: Ruler, name: "Gauge", role: "Deal Sizing", color: "text-emerald-400", model: "gpt-5.4" },
                { icon: FileText, name: "Mint", role: "Quote & Term Sheet", color: "text-cyan-400", model: "gpt-5.4" },
                { icon: Search, name: "Recon", role: "Third-Party Reports", color: "text-amber-400", model: "gpt-5.3-codex" },
                { icon: FolderArchive, name: "Vault", role: "Doc Classification", color: "text-violet-400", model: "gpt-5.3-codex" },
                { icon: Scale, name: "Arbiter", role: "AI Underwriting", color: "text-rose-400", model: "gpt-5.4" },
                { icon: GitBranch, name: "Pulse", role: "Pipeline Mgr", color: "text-blue-400", model: "gpt-5.3-codex-spark" },
                { icon: ClipboardList, name: "Ledger", role: "Task & Activity", color: "text-orange-400", model: "gpt-5.3-codex-spark" },
                { icon: Inbox, name: "Dispatch", role: "Inbox Triage", color: "text-teal-400", model: "gpt-5.3-codex" },
              ].map((a) => (
                <div key={a.name} className="flex items-center gap-2">
                  <a.icon className={`w-3 h-3 shrink-0 ${a.color}`} />
                  <span className="text-muted-foreground truncate">{a.name}</span>
                  <span className="text-[10px] text-muted-foreground/60 ml-auto shrink-0">{a.role}</span>
                  <span className="text-[9px] font-mono text-primary/60 shrink-0 hidden sm:inline">{a.model}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ─── KPI Cards ───────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Total Loan Volume"
          value={formatCurrency(kpis.totalLoanVolume)}
          subtitle={`${formatNumber(kpis.totalApplications)} applications`}
          icon={DollarSign}
          accent="text-green-500"
        />
        <KpiCard
          title="Avg Loan Size"
          value={formatCurrency(kpis.avgLoanSize)}
          subtitle={`Avg property: ${formatCurrency(kpis.avgPropertyValue)}`}
          icon={BarChart3}
          accent="text-blue-500"
        />
        <KpiCard
          title="Today"
          value={String(kpis.todayQuickApps + kpis.todayPreApprovals)}
          subtitle={`${kpis.last7DaysQuickApps} this week`}
          icon={Zap}
          accent="text-amber-500"
        />
        <KpiCard
          title="Conversion"
          value={`${kpis.conversionRate}%`}
          subtitle={`${kpis.linkedToPrequal} of ${kpis.totalQuickApps} → Pre-Qual`}
          icon={Target}
          accent="text-purple-500"
        />
      </div>
    </div>
  );
}

function KpiCard({ title, value, subtitle, icon: Icon, accent }: {
  title: string;
  value: string;
  subtitle: string;
  icon: any;
  accent: string;
}) {
  return (
    <Card>
      <CardContent className="pt-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium">{title}</p>
            <p className="text-2xl font-bold text-foreground mt-1">{value}</p>
            <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
          </div>
          <div className={`p-2 rounded-lg bg-muted ${accent}`}>
            <Icon className="w-5 h-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
