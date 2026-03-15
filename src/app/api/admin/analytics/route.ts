import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { quickApplications, preapprovalApplications, fullApplications } from "@/lib/db/schema";
import { sql, count, eq, gte, and, isNotNull } from "drizzle-orm";
import { getAuthUser } from "@/lib/db/admin-auth";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  // ─── Quick Apps ────────────────────────────────────────────
  const quickApps = await db
    .select({
      id: quickApplications.id,
      loanType: quickApplications.loanType,
      propertyState: quickApplications.propertyState,
      propertyValue: quickApplications.propertyValue,
      financingNeeded: quickApplications.financingNeeded,
      experienceLevel: quickApplications.experienceLevel,
      creditScoreRange: quickApplications.creditScoreRange,
      closingTimeline: quickApplications.closingTimeline,
      linkedPrequalId: quickApplications.linkedPrequalId,
      status: quickApplications.status,
      createdAt: quickApplications.createdAt,
    })
    .from(quickApplications);

  // ─── Pre-Approvals ────────────────────────────────────────
  const preApprovals = await db
    .select({
      id: preapprovalApplications.id,
      status: preapprovalApplications.status,
      decision: preapprovalApplications.decision,
      score: preapprovalApplications.score,
      loanDetails: preapprovalApplications.loanDetails,
      propertyInfo: preapprovalApplications.propertyInfo,
      createdAt: preapprovalApplications.createdAt,
    })
    .from(preapprovalApplications);

  // ─── Full Apps ────────────────────────────────────────────
  const fullApps = await db
    .select({
      id: fullApplications.id,
      status: fullApplications.status,
      loanType: fullApplications.loanType,
      createdAt: fullApplications.createdAt,
    })
    .from(fullApplications);

  // ─── Compute Metrics ──────────────────────────────────────

  // Parse currency strings to numbers
  const parseCurrency = (s: string | null): number => {
    if (!s) return 0;
    return parseInt(s.replace(/[^0-9]/g, "")) || 0;
  };

  // Totals
  const totalQuickApps = quickApps.length;
  const totalPreApprovals = preApprovals.length;
  const totalFullApps = fullApps.length;
  const totalApplications = totalQuickApps + totalPreApprovals + totalFullApps;

  // Today counts
  const todayQuickApps = quickApps.filter(a => new Date(a.createdAt) >= todayStart).length;
  const todayPreApprovals = preApprovals.filter(a => new Date(a.createdAt) >= todayStart).length;
  const last7DaysQuickApps = quickApps.filter(a => new Date(a.createdAt) >= sevenDaysAgo).length;
  const last30DaysQuickApps = quickApps.filter(a => new Date(a.createdAt) >= thirtyDaysAgo).length;

  // Loan volume from quick apps
  const totalLoanVolume = quickApps.reduce((sum, a) => sum + parseCurrency(a.financingNeeded), 0);
  const totalPropertyValue = quickApps.reduce((sum, a) => sum + parseCurrency(a.propertyValue), 0);
  const avgLoanSize = totalQuickApps > 0 ? Math.round(totalLoanVolume / totalQuickApps) : 0;
  const avgPropertyValue = totalQuickApps > 0 ? Math.round(totalPropertyValue / totalQuickApps) : 0;

  // Conversion funnel
  const linkedToPrequal = quickApps.filter(a => a.linkedPrequalId).length;
  const conversionRate = totalQuickApps > 0 ? Math.round((linkedToPrequal / totalQuickApps) * 100) : 0;

  // Pre-approval decisions
  const preApproved = preApprovals.filter(a => a.decision === "preliminarily_approved").length;
  const needsReview = preApprovals.filter(a => a.decision === "needs_review").length;
  const outsidePrograms = preApprovals.filter(a => a.decision === "outside_programs").length;
  const avgScore = preApprovals.length > 0
    ? Math.round(preApprovals.reduce((sum, a) => sum + (a.score || 0), 0) / preApprovals.length)
    : 0;

  // ─── Distributions ────────────────────────────────────────

  // Loan type distribution
  const loanTypeDistribution: Record<string, number> = {};
  const loanTypeLabels: Record<string, string> = {
    fix_and_flip: "Fix & Flip",
    bridge: "Bridge",
    ground_up: "Ground-Up",
    dscr_rental: "DSCR Rental",
    not_sure: "Not Sure",
  };
  quickApps.forEach(a => {
    const label = loanTypeLabels[a.loanType] || a.loanType;
    loanTypeDistribution[label] = (loanTypeDistribution[label] || 0) + 1;
  });

  // State distribution
  const stateDistribution: Record<string, number> = {};
  quickApps.forEach(a => {
    stateDistribution[a.propertyState] = (stateDistribution[a.propertyState] || 0) + 1;
  });

  // Credit score distribution
  const creditScoreDistribution: Record<string, number> = {};
  quickApps.forEach(a => {
    if (a.creditScoreRange) {
      creditScoreDistribution[a.creditScoreRange] = (creditScoreDistribution[a.creditScoreRange] || 0) + 1;
    }
  });

  // Experience distribution
  const experienceDistribution: Record<string, number> = {};
  const expLabels: Record<string, string> = { "0": "First-time", "1-2": "1-2 deals", "3-5": "3-5 deals", "6-10": "6-10 deals", "10+": "10+ deals" };
  quickApps.forEach(a => {
    if (!a.experienceLevel) return;
    const label = expLabels[a.experienceLevel] || a.experienceLevel;
    experienceDistribution[label] = (experienceDistribution[label] || 0) + 1;
  });

  // Timeline distribution
  const timelineDistribution: Record<string, number> = {};
  const timeLabels: Record<string, string> = { asap: "ASAP", "30_days": "30 days", "60_days": "60 days", "90_plus": "90+ days", exploring: "Exploring" };
  quickApps.forEach(a => {
    if (!a.closingTimeline) return;
    const label = timeLabels[a.closingTimeline] || a.closingTimeline;
    timelineDistribution[label] = (timelineDistribution[label] || 0) + 1;
  });

  // ─── Loan volume by type ──────────────────────────────────
  const volumeByType: Record<string, number> = {};
  quickApps.forEach(a => {
    const label = loanTypeLabels[a.loanType] || a.loanType;
    volumeByType[label] = (volumeByType[label] || 0) + parseCurrency(a.financingNeeded);
  });

  // ─── Applications over time (last 30 days) ────────────────
  const dailyApplications: { date: string; quickApps: number; preApprovals: number }[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    const dateStr = d.toISOString().split("T")[0];
    const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);

    dailyApplications.push({
      date: dateStr,
      quickApps: quickApps.filter(a => {
        const t = new Date(a.createdAt);
        return t >= dayStart && t < dayEnd;
      }).length,
      preApprovals: preApprovals.filter(a => {
        const t = new Date(a.createdAt);
        return t >= dayStart && t < dayEnd;
      }).length,
    });
  }

  return NextResponse.json({
    kpis: {
      totalApplications,
      totalQuickApps,
      totalPreApprovals,
      totalFullApps,
      todayQuickApps,
      todayPreApprovals,
      last7DaysQuickApps,
      last30DaysQuickApps,
      totalLoanVolume,
      totalPropertyValue,
      avgLoanSize,
      avgPropertyValue,
      linkedToPrequal,
      conversionRate,
      preApproved,
      needsReview,
      outsidePrograms,
      avgScore,
    },
    distributions: {
      loanType: Object.entries(loanTypeDistribution).map(([name, value]) => ({ name, value })),
      state: Object.entries(stateDistribution)
        .sort((a, b) => b[1] - a[1])
        .map(([name, value]) => ({ name, value })),
      creditScore: Object.entries(creditScoreDistribution).map(([name, value]) => ({ name, value })),
      experience: Object.entries(experienceDistribution).map(([name, value]) => ({ name, value })),
      timeline: Object.entries(timelineDistribution).map(([name, value]) => ({ name, value })),
      volumeByType: Object.entries(volumeByType)
        .sort((a, b) => b[1] - a[1])
        .map(([name, value]) => ({ name, value })),
    },
    trends: {
      dailyApplications,
    },
    pipeline: {
      quickApps: totalQuickApps,
      linkedToPrequal,
      preApprovals: totalPreApprovals,
      preApproved,
      fullApps: totalFullApps,
    },
  });
}
