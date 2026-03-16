import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/db/admin-auth";
import { db } from "@/lib/db";
import { checklistItems } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { logActivity } from "@/lib/db/audit";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  try {
    const body = await request.json();
    const now = new Date();

    // Build update
    const updateData: Record<string, any> = { updatedAt: now };
    const allowedFields = [
      "status", "documentId", "vendorName", "vendorNotes", "notes",
      "requestedAt", "orderedAt", "receivedAt", "approvedAt", "expiresAt",
    ];

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updateData[field] = body[field];
      }
    }

    // Auto-set timestamps based on status changes
    if (body.status === "ordered" && !body.orderedAt) {
      updateData.orderedAt = now;
    }
    if (body.status === "received" && !body.receivedAt) {
      updateData.receivedAt = now;
    }
    if (body.status === "approved" && !body.approvedAt) {
      updateData.approvedAt = now;
    }
    if (body.status === "requested" && !body.requestedAt) {
      updateData.requestedAt = now;
    }

    // Compute expiresAt if receiving a doc with currency days
    if (body.status === "received") {
      const [item] = await db
        .select()
        .from(checklistItems)
        .where(eq(checklistItems.id, id));
      if (item?.currencyDays) {
        updateData.expiresAt = new Date(
          (updateData.receivedAt || now).getTime() + item.currencyDays * 24 * 60 * 60 * 1000
        );
      }
    }

    const [updated] = await db
      .update(checklistItems)
      .set(updateData)
      .where(eq(checklistItems.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }

    // Log activity
    const actionLabel = body.status === "ordered"
      ? `Ordered: ${updated.label}${body.vendorName ? ` from ${body.vendorName}` : ""}`
      : body.status === "received"
      ? `Received: ${updated.label}`
      : body.status === "approved"
      ? `Approved: ${updated.label}`
      : body.status === "waived"
      ? `Waived: ${updated.label}`
      : body.status === "requested"
      ? `Requested from borrower: ${updated.label}`
      : `Updated checklist: ${updated.label} → ${body.status}`;

    logActivity({
      applicationId: updated.dealId,
      activityType: "checklist_item_updated",
      description: actionLabel,
      newValue: { itemKey: updated.itemKey, status: body.status, vendorName: body.vendorName },
      performedBy: user.email,
      performedByName: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email,
    }).catch(() => {});

    return NextResponse.json({ success: true, item: updated });
  } catch (error) {
    console.error("Error updating checklist item:", error);
    return NextResponse.json({ error: "Failed to update" }, { status: 500 });
  }
}
