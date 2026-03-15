import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { cronJobRuns } from "@/lib/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { getAuthUser } from "@/lib/db/admin-auth";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Get last 50 runs
  const runs = await db
    .select()
    .from(cronJobRuns)
    .orderBy(desc(cronJobRuns.startedAt))
    .limit(50);

  // Get latest run per job
  const jobNames = ["cleanup-tokens", "pipeline-summary", "health-check", "analytics-snapshot"];
  const latestByJob: Record<string, any> = {};

  for (const name of jobNames) {
    const [latest] = await db
      .select()
      .from(cronJobRuns)
      .where(eq(cronJobRuns.jobName, name))
      .orderBy(desc(cronJobRuns.startedAt))
      .limit(1);
    latestByJob[name] = latest || null;
  }

  return NextResponse.json({ runs, latestByJob });
}
