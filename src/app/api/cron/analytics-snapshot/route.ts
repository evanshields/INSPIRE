import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  quickApplications,
  preapprovalApplications,
  fullApplications,
  cronJobRuns,
} from "@/lib/db/schema";
import { eq } from "drizzle-orm";

const CRON_SECRET = process.env.CRON_SECRET || "inspire-cron-2026";

export async function POST(request: NextRequest) {
  if (request.headers.get("x-cron-secret") !== CRON_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const startedAt = new Date();
  const [run] = await db
    .insert(cronJobRuns)
    .values({ jobName: "analytics-snapshot", status: "running", startedAt })
    .returning({ id: cronJobRuns.id });

  try {
    const allQuick = await db.select().from(quickApplications);
    const allPrequal = await db.select().from(preapprovalApplications);
    const allFull = await db.select().from(fullApplications);

    const parseCurrency = (s: string | null): number => {
      if (!s) return 0;
      return parseInt(s.replace(/[^0-9]/g, "")) || 0;
    };

    const totalVolume = allQuick.reduce((sum, a) => sum + parseCurrency(a.financingNeeded), 0);
    const totalPropertyValue = allQuick.reduce((sum, a) => sum + parseCurrency(a.propertyValue), 0);

    // Loan type breakdown
    const loanTypes: Record<string, number> = {};
    allQuick.forEach(a => {
      loanTypes[a.loanType] = (loanTypes[a.loanType] || 0) + 1;
    });

    // State breakdown
    const states: Record<string, number> = {};
    allQuick.forEach(a => {
      states[a.propertyState] = (states[a.propertyState] || 0) + 1;
    });

    // Pre-qual decisions
    const decisions: Record<string, number> = {};
    allPrequal.forEach(a => {
      if (a.decision) {
        decisions[a.decision] = (decisions[a.decision] || 0) + 1;
      }
    });

    const snapshot = {
      date: startedAt.toISOString().split("T")[0],
      counts: {
        quickApps: allQuick.length,
        preQuals: allPrequal.length,
        fullApps: allFull.length,
        total: allQuick.length + allPrequal.length + allFull.length,
      },
      volume: {
        totalLoanVolume: totalVolume,
        totalPropertyValue,
        avgLoanSize: allQuick.length > 0 ? Math.round(totalVolume / allQuick.length) : 0,
        avgPropertyValue: allQuick.length > 0 ? Math.round(totalPropertyValue / allQuick.length) : 0,
      },
      conversion: {
        linkedToPrequal: allQuick.filter(a => a.linkedPrequalId).length,
        conversionRate: allQuick.length > 0
          ? Math.round((allQuick.filter(a => a.linkedPrequalId).length / allQuick.length) * 100)
          : 0,
      },
      decisions,
      loanTypes,
      topStates: Object.entries(states).sort((a, b) => b[1] - a[1]).slice(0, 10),
    };

    const completedAt = new Date();
    await db
      .update(cronJobRuns)
      .set({
        status: "success",
        result: snapshot,
        durationMs: completedAt.getTime() - startedAt.getTime(),
        completedAt,
      })
      .where(eq(cronJobRuns.id, run.id));

    return NextResponse.json({ success: true, snapshot });
  } catch (error: any) {
    const completedAt = new Date();
    await db
      .update(cronJobRuns)
      .set({
        status: "error",
        error: error.message,
        durationMs: completedAt.getTime() - startedAt.getTime(),
        completedAt,
      })
      .where(eq(cronJobRuns.id, run.id));

    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
