import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/db/admin-auth";
import { db } from "@/lib/db";
import { tasks } from "@/lib/db/schema";
import { eq, sql, desc } from "drizzle-orm";

// GET /api/admin/tasks/[dealId] — get all tasks for a specific deal
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ dealId: string }> }
) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { dealId } = await params;

  const dealTasks = await db
    .select()
    .from(tasks)
    .where(eq(tasks.dealId, dealId))
    .orderBy(
      sql`case ${tasks.status} when 'open' then 0 when 'in_progress' then 1 when 'complete' then 2 when 'cancelled' then 3 end`,
      sql`case ${tasks.priority} when 'urgent' then 0 when 'high' then 1 when 'medium' then 2 when 'low' then 3 end`,
      tasks.dueDate
    );

  return NextResponse.json({ tasks: dealTasks });
}
