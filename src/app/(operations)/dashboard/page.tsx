"use client";

import { useState, useEffect } from "react";
import {
  DollarSign,
  BarChart3,
  Zap,
  Target,
  Users,
  Bot,
  Handshake,
  RefreshCw,
  Loader2,
  Landmark,
  TrendingUp,
  FileText,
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-heading font-semibold text-foreground tracking-tight">
            Inspire
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Real-time operations across the USDV Capital lending platform
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchData} disabled={loading}>
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {/* ─── Summary Cards: Loans, Partners, Agents ──────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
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
              <Bot className="w-4 h-4 text-purple-500" />
              <CardTitle className="text-sm font-medium">Agents</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center justify-center h-32 text-center">
              <Bot className="w-8 h-8 text-muted-foreground/30 mb-2" />
              <p className="text-sm text-muted-foreground">OpenClaw AI agents</p>
              <p className="text-xs text-muted-foreground/60 mt-1">Check Agents page for gateway status</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ─── KPI Cards ───────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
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
