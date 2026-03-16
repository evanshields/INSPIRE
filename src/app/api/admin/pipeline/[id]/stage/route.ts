import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/db/admin-auth";
import { db } from "@/lib/db";
import { deals, activityLogs } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { PIPELINE_STAGE_CONFIG } from "@/lib/constants";

const STAGE_ORDER = [
  "prospect",
  "application",
  "quote",
  "initial_uw",
  "processing",
  "underwriting",
  "closing",
  "funded",
];

// PATCH /api/admin/pipeline/[id]/stage — move deal to a new stage
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = await request.json();
  const { stage, reason } = body;

  if (!stage || !PIPELINE_STAGE_CONFIG[stage]) {
    return NextResponse.json({ error: "Invalid stage" }, { status: 400 });
  }

  // Fetch current deal
  const [deal] = await db.select().from(deals).where(eq(deals.id, id));
  if (!deal) {
    return NextResponse.json({ error: "Deal not found" }, { status: 404 });
  }

  const currentStage = deal.pipelineStage;
  if (currentStage === stage) {
    return NextResponse.json({ error: "Already in this stage" }, { status: 400 });
  }

  // Validate stage transition
  const currentIdx = STAGE_ORDER.indexOf(currentStage);
  const targetIdx = STAGE_ORDER.indexOf(stage);
  const isArchiving = stage === "archived";
  const isUnarchiving = currentStage === "archived";
  const isForward = targetIdx > currentIdx;
  const isBackward = targetIdx < currentIdx && targetIdx >= 0;

  // Allow: forward moves, archiving from any stage, unarchiving, backward with reason
  if (!isArchiving && !isUnarchiving && isBackward && !reason) {
    return NextResponse.json(
      { error: "Moving backward requires a reason" },
      { status: 400 }
    );
  }

  // Update stage history
  const now = new Date();
  const history = Array.isArray(deal.stageHistory) ? [...(deal.stageHistory as Array<Record<string, string>>)] : [];

  // Close out current stage entry
  if (history.length > 0) {
    const last = history[history.length - 1];
    if (!last.exitedAt) {
      last.exitedAt = now.toISOString();
    }
  }

  // Add new stage entry
  history.push({
    stage,
    enteredAt: now.toISOString(),
    ...(reason ? { reason } : {}),
  });

  await db
    .update(deals)
    .set({
      pipelineStage: stage,
      stageEnteredAt: now,
      stageHistory: history,
      updatedAt: now,
    })
    .where(eq(deals.id, id));

  // Log the activity
  const appId = deal.fullAppId || deal.prequalId || deal.quickAppId || deal.id;
  await db.insert(activityLogs).values({
    applicationId: appId,
    activityType: "stage_changed",
    description: `Pipeline stage changed from ${PIPELINE_STAGE_CONFIG[currentStage]?.label || currentStage} to ${PIPELINE_STAGE_CONFIG[stage]?.label || stage}${reason ? `: ${reason}` : ""}`,
    previousValue: { stage: currentStage },
    newValue: { stage, reason },
    performedBy: user.email,
    performedByName: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email,
  });

  return NextResponse.json({
    success: true,
    deal: {
      id: deal.id,
      previousStage: currentStage,
      newStage: stage,
    },
  });
}
