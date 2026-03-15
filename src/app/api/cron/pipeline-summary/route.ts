import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  quickApplications,
  preapprovalApplications,
  fullApplications,
  cronJobRuns,
} from "@/lib/db/schema";
import { gte, eq } from "drizzle-orm";

const CRON_SECRET = process.env.CRON_SECRET || "inspire-cron-2026";
const NOTIFICATION_EMAIL = process.env.NOTIFICATION_EMAIL || "todd@usdvcapital.com";

export async function POST(request: NextRequest) {
  if (request.headers.get("x-cron-secret") !== CRON_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const startedAt = new Date();
  const [run] = await db
    .insert(cronJobRuns)
    .values({ jobName: "pipeline-summary", status: "running", startedAt })
    .returning({ id: cronJobRuns.id });

  try {
    const now = new Date();
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    // Fetch all apps
    const allQuick = await db.select().from(quickApplications);
    const allPrequal = await db.select().from(preapprovalApplications);
    const allFull = await db.select().from(fullApplications);

    // Yesterday's counts
    const yesterdayQuick = allQuick.filter(a => new Date(a.createdAt) >= yesterday).length;
    const yesterdayPrequal = allPrequal.filter(a => new Date(a.createdAt) >= yesterday).length;

    // 7-day counts
    const weekQuick = allQuick.filter(a => new Date(a.createdAt) >= sevenDaysAgo).length;
    const weekPrequal = allPrequal.filter(a => new Date(a.createdAt) >= sevenDaysAgo).length;

    // Pipeline stats
    const preApproved = allPrequal.filter(a => a.decision === "preliminarily_approved").length;
    const needsReview = allPrequal.filter(a => a.decision === "needs_review").length;
    const linked = allQuick.filter(a => a.linkedPrequalId).length;

    // Loan volume
    const parseCurrency = (s: string | null): number => {
      if (!s) return 0;
      return parseInt(s.replace(/[^0-9]/g, "")) || 0;
    };
    const totalVolume = allQuick.reduce((sum, a) => sum + parseCurrency(a.financingNeeded), 0);

    const summary = {
      date: now.toISOString().split("T")[0],
      totals: {
        quickApps: allQuick.length,
        preQuals: allPrequal.length,
        fullApps: allFull.length,
        totalVolume,
      },
      last24h: { quickApps: yesterdayQuick, preQuals: yesterdayPrequal },
      last7d: { quickApps: weekQuick, preQuals: weekPrequal },
      pipeline: { preApproved, needsReview, linkedToPrequal: linked },
    };

    // Send email
    const resendApiKey = process.env.RESEND_API_KEY;
    if (resendApiKey) {
      const { Resend } = await import("resend");
      const resend = new Resend(resendApiKey);

      const formatCurrency = (n: number) =>
        n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(1)}M` : `$${(n / 1_000).toFixed(0)}K`;

      await resend.emails.send({
        from: "Inspire <inspire@inspire.usdvcapital.com>",
        to: NOTIFICATION_EMAIL,
        subject: `Inspire Daily: ${yesterdayQuick + yesterdayPrequal} new apps, ${formatCurrency(totalVolume)} total volume`,
        text: [
          `INSPIRE DAILY PIPELINE SUMMARY — ${summary.date}`,
          "",
          "LAST 24 HOURS",
          `  Quick Apps: ${yesterdayQuick}`,
          `  Pre-Quals: ${yesterdayPrequal}`,
          "",
          "LAST 7 DAYS",
          `  Quick Apps: ${weekQuick}`,
          `  Pre-Quals: ${weekPrequal}`,
          "",
          "ALL TIME TOTALS",
          `  Quick Apps: ${allQuick.length}`,
          `  Pre-Qualifications: ${allPrequal.length}`,
          `  Full Applications: ${allFull.length}`,
          `  Total Loan Volume: ${formatCurrency(totalVolume)}`,
          "",
          "PIPELINE",
          `  Pre-Approved: ${preApproved}`,
          `  Needs Review: ${needsReview}`,
          `  Quick → Pre-Qual: ${linked}`,
          "",
          "https://inspire.usdvcapital.com/dashboard",
        ].join("\n"),
        html: `
          <div style="font-family: 'Segoe UI', sans-serif; max-width: 500px; margin: 0 auto; padding: 20px;">
            <h2 style="margin: 0 0 4px; color: #000;">Inspire Daily Pipeline</h2>
            <p style="margin: 0 0 20px; color: #888; font-size: 13px;">${summary.date}</p>
            <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
              <tr style="border-bottom: 1px solid #eee;">
                <td style="padding: 10px 0; color: #666;">Last 24h — Quick Apps</td>
                <td style="padding: 10px 0; text-align: right; font-weight: 700;">${yesterdayQuick}</td>
              </tr>
              <tr style="border-bottom: 1px solid #eee;">
                <td style="padding: 10px 0; color: #666;">Last 24h — Pre-Quals</td>
                <td style="padding: 10px 0; text-align: right; font-weight: 700;">${yesterdayPrequal}</td>
              </tr>
              <tr style="border-bottom: 1px solid #eee;">
                <td style="padding: 10px 0; color: #666;">7-Day Quick Apps</td>
                <td style="padding: 10px 0; text-align: right; font-weight: 700;">${weekQuick}</td>
              </tr>
              <tr style="border-bottom: 2px solid #000;">
                <td style="padding: 10px 0; color: #666;">7-Day Pre-Quals</td>
                <td style="padding: 10px 0; text-align: right; font-weight: 700;">${weekPrequal}</td>
              </tr>
              <tr style="border-bottom: 1px solid #eee;">
                <td style="padding: 10px 0; color: #666;">Total Quick Apps</td>
                <td style="padding: 10px 0; text-align: right; font-weight: 700;">${allQuick.length}</td>
              </tr>
              <tr style="border-bottom: 1px solid #eee;">
                <td style="padding: 10px 0; color: #666;">Total Pre-Quals</td>
                <td style="padding: 10px 0; text-align: right; font-weight: 700;">${allPrequal.length}</td>
              </tr>
              <tr style="border-bottom: 1px solid #eee;">
                <td style="padding: 10px 0; color: #666;">Total Full Apps</td>
                <td style="padding: 10px 0; text-align: right; font-weight: 700;">${allFull.length}</td>
              </tr>
              <tr style="border-bottom: 2px solid #000;">
                <td style="padding: 10px 0; color: #666;">Total Loan Volume</td>
                <td style="padding: 10px 0; text-align: right; font-weight: 700; color: #10B981;">${formatCurrency(totalVolume)}</td>
              </tr>
              <tr style="border-bottom: 1px solid #eee;">
                <td style="padding: 10px 0; color: #666;">Pre-Approved</td>
                <td style="padding: 10px 0; text-align: right; font-weight: 700; color: #10B981;">${preApproved}</td>
              </tr>
              <tr style="border-bottom: 1px solid #eee;">
                <td style="padding: 10px 0; color: #666;">Needs Review</td>
                <td style="padding: 10px 0; text-align: right; font-weight: 700; color: #F59E0B;">${needsReview}</td>
              </tr>
              <tr>
                <td style="padding: 10px 0; color: #666;">Quick → Pre-Qual</td>
                <td style="padding: 10px 0; text-align: right; font-weight: 700;">${linked}</td>
              </tr>
            </table>
            <p style="margin: 24px 0 0; text-align: center;">
              <a href="https://inspire.usdvcapital.com/dashboard" style="color: #0171E2; font-size: 13px;">View Dashboard</a>
            </p>
          </div>
        `,
      });
    }

    const completedAt = new Date();
    await db
      .update(cronJobRuns)
      .set({
        status: "success",
        result: summary,
        durationMs: completedAt.getTime() - startedAt.getTime(),
        completedAt,
      })
      .where(eq(cronJobRuns.id, run.id));

    return NextResponse.json({ success: true, summary });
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
