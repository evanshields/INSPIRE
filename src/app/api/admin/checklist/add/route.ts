import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/db/admin-auth";
import { db } from "@/lib/db";
import { checklistItems } from "@/lib/db/schema";
import { logActivity } from "@/lib/db/audit";

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { dealId, dealType, label, source, group, category, required, notes } = body;

    if (!dealId || !label || !source) {
      return NextResponse.json(
        { error: "dealId, label, and source are required" },
        { status: 400 }
      );
    }

    // Generate a unique itemKey from label
    const itemKey = "custom_" + label.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 40);

    const [inserted] = await db
      .insert(checklistItems)
      .values({
        dealId,
        dealType: dealType || "full",
        itemKey,
        label,
        source, // 'borrower' or 'internal'
        group: group || (source === "borrower" ? "Additional Items" : "Additional Orders"),
        category: category || null,
        required: required ?? true,
        status: "missing",
        notes: notes || null,
        sortOrder: 999,
      })
      .returning();

    // Log activity
    const senderName = [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email;
    logActivity({
      applicationId: dealId,
      activityType: "checklist_item_added",
      description: `Added ${source} checklist item: ${label}`,
      newValue: { label, source, required },
      performedBy: user.email,
      performedByName: senderName,
    }).catch(() => {});

    return NextResponse.json({ success: true, item: inserted });
  } catch (error) {
    console.error("Error adding checklist item:", error);
    return NextResponse.json({ error: "Failed to add item" }, { status: 500 });
  }
}
