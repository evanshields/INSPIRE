import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/db/admin-auth";
import { db } from "@/lib/db";
import { preapprovalApplications, quickApplications, fullApplications } from "@/lib/db/schema";
import { desc } from "drizzle-orm";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [preapprovals, quickApps, fullApps] = await Promise.all([
    db.select().from(preapprovalApplications).orderBy(desc(preapprovalApplications.createdAt)).limit(100),
    db.select().from(quickApplications).orderBy(desc(quickApplications.createdAt)).limit(100),
    db.select().from(fullApplications).orderBy(desc(fullApplications.createdAt)).limit(100),
  ]);

  return NextResponse.json({
    preapprovals,
    quickApps,
    fullApps,
    totals: {
      preapprovals: preapprovals.length,
      quickApps: quickApps.length,
      fullApps: fullApps.length,
    },
  });
}
