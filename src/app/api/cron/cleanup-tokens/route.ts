import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { borrowerSessions, adminSessions, cronJobRuns } from "@/lib/db/schema";
import { lt, and, eq } from "drizzle-orm";

const CRON_SECRET = process.env.CRON_SECRET || "inspire-cron-2026";

export async function POST(request: NextRequest) {
  if (request.headers.get("x-cron-secret") !== CRON_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const startedAt = new Date();
  const [run] = await db
    .insert(cronJobRuns)
    .values({ jobName: "cleanup-tokens", status: "running", startedAt })
    .returning({ id: cronJobRuns.id });

  try {
    const now = new Date();

    // Delete expired/used borrower magic link tokens
    const expiredBorrower = await db
      .delete(borrowerSessions)
      .where(lt(borrowerSessions.expiresAt, now))
      .returning({ id: borrowerSessions.id });

    // Delete expired admin sessions
    const expiredAdmin = await db
      .delete(adminSessions)
      .where(lt(adminSessions.expiresAt, now))
      .returning({ id: adminSessions.id });

    const result = {
      borrowerTokensDeleted: expiredBorrower.length,
      adminSessionsDeleted: expiredAdmin.length,
    };

    const completedAt = new Date();
    await db
      .update(cronJobRuns)
      .set({
        status: "success",
        result,
        durationMs: completedAt.getTime() - startedAt.getTime(),
        completedAt,
      })
      .where(eq(cronJobRuns.id, run.id));

    return NextResponse.json({ success: true, ...result });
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
