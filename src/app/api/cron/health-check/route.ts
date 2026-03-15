import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { cronJobRuns } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { getGatewayHealth, getAgentStatus } from "@/lib/openclaw";

const CRON_SECRET = process.env.CRON_SECRET || "inspire-cron-2026";
const NOTIFICATION_EMAIL = process.env.NOTIFICATION_EMAIL || "todd@usdvcapital.com";

export async function POST(request: NextRequest) {
  if (request.headers.get("x-cron-secret") !== CRON_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const startedAt = new Date();
  const [run] = await db
    .insert(cronJobRuns)
    .values({ jobName: "health-check", status: "running", startedAt })
    .returning({ id: cronJobRuns.id });

  try {
    // Check OpenClaw gateway
    const gateway = await getGatewayHealth();
    const agents = await getAgentStatus();

    // Check database connectivity (we're already connected if we got here)
    const dbHealthy = true;

    // Check Inspire app (self-check)
    let appHealthy = true;
    try {
      const res = await fetch("http://localhost:3001/api/admin/session", {
        signal: AbortSignal.timeout(5000),
      });
      appHealthy = res.status === 200 || res.status === 401; // 401 = app is running, just not authed
    } catch {
      appHealthy = false;
    }

    const result = {
      timestamp: startedAt.toISOString(),
      inspire: { healthy: appHealthy },
      database: { healthy: dbHealthy },
      openclaw: {
        healthy: gateway.healthy,
        url: gateway.url,
        agentCount: agents.length,
      },
    };

    const allHealthy = appHealthy && dbHealthy && gateway.healthy;

    // Send alert email only if something is down
    if (!allHealthy) {
      const resendApiKey = process.env.RESEND_API_KEY;
      if (resendApiKey) {
        const { Resend } = await import("resend");
        const resend = new Resend(resendApiKey);

        const issues = [];
        if (!appHealthy) issues.push("Inspire app is not responding");
        if (!dbHealthy) issues.push("Database connection failed");
        if (!gateway.healthy) issues.push("OpenClaw gateway is offline");

        await resend.emails.send({
          from: "Inspire Alerts <inspire@inspire.usdvcapital.com>",
          to: NOTIFICATION_EMAIL,
          subject: `[ALERT] Inspire Health Check Failed — ${issues.length} issue(s)`,
          text: [
            "INSPIRE HEALTH CHECK ALERT",
            "",
            ...issues.map(i => `  ⚠ ${i}`),
            "",
            `Inspire App: ${appHealthy ? "OK" : "DOWN"}`,
            `Database: ${dbHealthy ? "OK" : "DOWN"}`,
            `OpenClaw Gateway: ${gateway.healthy ? "OK" : "DOWN"}`,
            `OpenClaw Agents: ${agents.length}`,
            "",
            "https://inspire.usdvcapital.com/agents",
          ].join("\n"),
        });
      }
    }

    const completedAt = new Date();
    await db
      .update(cronJobRuns)
      .set({
        status: allHealthy ? "success" : "error",
        result,
        error: allHealthy ? null : "One or more services unhealthy",
        durationMs: completedAt.getTime() - startedAt.getTime(),
        completedAt,
      })
      .where(eq(cronJobRuns.id, run.id));

    return NextResponse.json({ success: true, healthy: allHealthy, ...result });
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
