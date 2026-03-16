import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/db/admin-auth";
import { db } from "@/lib/db";
import { tasks, activityLogs, deals } from "@/lib/db/schema";
import { eq, and, or, sql, desc } from "drizzle-orm";

// GET /api/admin/tasks — list tasks (optionally filtered)
export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const dealId = searchParams.get("dealId");
  const assignedTo = searchParams.get("assignedTo");
  const status = searchParams.get("status");
  const priority = searchParams.get("priority");

  const conditions = [];
  if (dealId) conditions.push(eq(tasks.dealId, dealId));
  if (assignedTo) conditions.push(eq(tasks.assignedTo, assignedTo));
  if (status) {
    if (status === "active") {
      conditions.push(or(eq(tasks.status, "open"), eq(tasks.status, "in_progress")));
    } else {
      conditions.push(eq(tasks.status, status));
    }
  }
  if (priority) conditions.push(eq(tasks.priority, priority));

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const allTasks = await db
    .select()
    .from(tasks)
    .where(whereClause)
    .orderBy(
      sql`case ${tasks.priority} when 'urgent' then 0 when 'high' then 1 when 'medium' then 2 when 'low' then 3 end`,
      tasks.dueDate,
      desc(tasks.createdAt)
    );

  return NextResponse.json({ tasks: allTasks });
}

// POST /api/admin/tasks — create a new task
export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { dealId, title, description, category, priority, dueDate, assignedTo } = body;

  if (!dealId || !title) {
    return NextResponse.json(
      { error: "dealId and title are required" },
      { status: 400 }
    );
  }

  // Verify deal exists
  const [deal] = await db.select().from(deals).where(eq(deals.id, dealId));
  if (!deal) {
    return NextResponse.json({ error: "Deal not found" }, { status: 404 });
  }

  const [task] = await db
    .insert(tasks)
    .values({
      dealId,
      title,
      description: description || undefined,
      category: category || "general",
      priority: priority || "medium",
      dueDate: dueDate ? new Date(dueDate) : undefined,
      assignedTo: assignedTo || undefined,
      assignedBy: user.email,
    })
    .returning();

  // Log activity
  const appId = deal.fullAppId || deal.prequalId || deal.quickAppId || deal.id;
  await db.insert(activityLogs).values({
    applicationId: appId,
    activityType: "task_created",
    description: `Task created: ${title}`,
    newValue: { taskId: task.id, title, assignedTo, dueDate },
    performedBy: user.email,
    performedByName: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email,
  });

  return NextResponse.json({ task }, { status: 201 });
}

// PATCH /api/admin/tasks — update a task
export async function PATCH(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { id, ...updates } = body;

  if (!id) {
    return NextResponse.json({ error: "Task id is required" }, { status: 400 });
  }

  const [existing] = await db.select().from(tasks).where(eq(tasks.id, id));
  if (!existing) {
    return NextResponse.json({ error: "Task not found" }, { status: 404 });
  }

  const updateData: Record<string, unknown> = { updatedAt: new Date() };

  if (updates.title !== undefined) updateData.title = updates.title;
  if (updates.description !== undefined) updateData.description = updates.description;
  if (updates.category !== undefined) updateData.category = updates.category;
  if (updates.priority !== undefined) updateData.priority = updates.priority;
  if (updates.dueDate !== undefined) updateData.dueDate = updates.dueDate ? new Date(updates.dueDate) : null;
  if (updates.assignedTo !== undefined) updateData.assignedTo = updates.assignedTo;

  if (updates.status !== undefined) {
    updateData.status = updates.status;
    if (updates.status === "complete") {
      updateData.completedAt = new Date();
      updateData.completedBy = user.email;
    } else {
      updateData.completedAt = null;
      updateData.completedBy = null;
    }
  }

  const [updated] = await db
    .update(tasks)
    .set(updateData)
    .where(eq(tasks.id, id))
    .returning();

  // Log if status changed
  if (updates.status && updates.status !== existing.status) {
    const [deal] = await db.select().from(deals).where(eq(deals.id, existing.dealId));
    const appId = deal?.fullAppId || deal?.prequalId || deal?.quickAppId || existing.dealId;
    await db.insert(activityLogs).values({
      applicationId: appId,
      activityType: "task_updated",
      description: `Task "${existing.title}" status changed to ${updates.status}`,
      previousValue: { status: existing.status },
      newValue: { status: updates.status },
      performedBy: user.email,
      performedByName: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email,
    });
  }

  return NextResponse.json({ task: updated });
}
