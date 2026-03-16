import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/db/admin-auth";
import { db } from "@/lib/db";
import { deals, tasks } from "@/lib/db/schema";
import { eq, sql, and, ne } from "drizzle-orm";

// GET /api/admin/pipeline — fetch all deals with task counts
export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const loanType = searchParams.get("loanType");
  const assignedTo = searchParams.get("assignedTo");
  const priority = searchParams.get("priority");
  const stage = searchParams.get("stage");

  // Build conditions
  const conditions = [];
  if (loanType) conditions.push(eq(deals.loanType, loanType));
  if (assignedTo) conditions.push(eq(deals.assignedTo, assignedTo));
  if (priority) conditions.push(eq(deals.priority, priority));
  if (stage) conditions.push(eq(deals.pipelineStage, stage));

  // Get all deals (or filtered)
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const allDeals = await db
    .select()
    .from(deals)
    .where(whereClause)
    .orderBy(deals.createdAt);

  // Get open task counts per deal in one query
  const taskCounts = await db
    .select({
      dealId: tasks.dealId,
      total: sql<number>`count(*)::int`,
      open: sql<number>`count(*) filter (where ${tasks.status} in ('open', 'in_progress'))::int`,
      overdue: sql<number>`count(*) filter (where ${tasks.status} in ('open', 'in_progress') and ${tasks.dueDate} < now())::int`,
    })
    .from(tasks)
    .where(ne(tasks.status, "cancelled"))
    .groupBy(tasks.dealId);

  const taskMap = new Map(taskCounts.map((t) => [t.dealId, t]));

  // Enrich deals with task counts and computed fields
  const enrichedDeals = allDeals.map((deal) => {
    const tc = taskMap.get(deal.id) || { total: 0, open: 0, overdue: 0 };
    const now = new Date();
    const stageEnteredAt = new Date(deal.stageEnteredAt);
    const daysInStage = Math.floor(
      (now.getTime() - stageEnteredAt.getTime()) / (1000 * 60 * 60 * 24)
    );

    return {
      ...deal,
      taskCount: tc.total,
      openTaskCount: tc.open,
      overdueTaskCount: tc.overdue,
      daysInStage,
    };
  });

  // Group by stage
  const grouped: Record<string, typeof enrichedDeals> = {};
  for (const deal of enrichedDeals) {
    const s = deal.pipelineStage;
    if (!grouped[s]) grouped[s] = [];
    grouped[s].push(deal);
  }

  // Stage summaries
  const stageSummaries = Object.entries(grouped).map(([stageName, stageDeals]) => ({
    stage: stageName,
    count: stageDeals.length,
    totalValue: stageDeals.reduce((sum, d) => {
      const amt = parseFloat(String(d.loanAmount || "0").replace(/[^0-9.]/g, ""));
      return sum + (isNaN(amt) ? 0 : amt);
    }, 0),
  }));

  return NextResponse.json({
    deals: enrichedDeals,
    grouped,
    stageSummaries,
    total: allDeals.length,
  });
}
