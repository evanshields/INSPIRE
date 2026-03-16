import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/db/admin-auth";
import { db } from "@/lib/db";
import { checklistItems, checklistRequests, uploadTokens } from "@/lib/db/schema";
import { eq, and, inArray } from "drizzle-orm";
import { sendDocumentRequest } from "@/lib/email";
import { logActivity } from "@/lib/db/audit";
import crypto from "crypto";

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { dealId, recipientEmail, recipientName, itemIds, message } = body;

    if (!dealId || !recipientEmail || !itemIds?.length) {
      return NextResponse.json(
        { error: "dealId, recipientEmail, and itemIds are required" },
        { status: 400 }
      );
    }

    // Fetch the checklist items being requested
    const items = await db
      .select()
      .from(checklistItems)
      .where(
        and(
          eq(checklistItems.dealId, dealId),
          inArray(checklistItems.id, itemIds)
        )
      );

    if (items.length === 0) {
      return NextResponse.json({ error: "No matching items found" }, { status: 404 });
    }

    // Find or create an upload token for this deal
    let uploadUrl: string | undefined;
    const [existingToken] = await db
      .select()
      .from(uploadTokens)
      .where(
        and(
          eq(uploadTokens.dealId, dealId),
          eq(uploadTokens.isActive, true)
        )
      )
      .limit(1);

    if (existingToken) {
      uploadUrl = `https://upload.usdvcapital.com/${existingToken.token}`;
    } else {
      // Create a new upload token
      const token = crypto.randomBytes(32).toString("hex");
      await db.insert(uploadTokens).values({
        dealId,
        dealType: items[0].dealType,
        token,
        label: `Document Request - ${recipientName || recipientEmail}`,
        createdBy: user.email,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      });
      uploadUrl = `https://upload.usdvcapital.com/${token}`;
    }

    // Send the email
    const senderName = [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email;
    const messageId = await sendDocumentRequest({
      recipientEmail,
      recipientName: recipientName || recipientEmail,
      items: items.map((i) => ({ label: i.label, required: i.required })),
      personalMessage: message,
      uploadUrl,
      senderName,
    });

    // Update item statuses to "requested"
    const now = new Date();
    for (const item of items) {
      if (item.status === "missing") {
        await db
          .update(checklistItems)
          .set({ status: "requested", requestedAt: now, updatedAt: now })
          .where(eq(checklistItems.id, item.id));
      }
    }

    // Create request record
    await db.insert(checklistRequests).values({
      dealId,
      recipientEmail,
      recipientName: recipientName || null,
      itemIds: itemIds,
      channel: "email",
      messageId: messageId || null,
      sentBy: user.email,
      sentByName: senderName,
    });

    // Log activity
    logActivity({
      applicationId: dealId,
      activityType: "documents_requested",
      description: `Requested ${items.length} document(s) from ${recipientName || recipientEmail}`,
      newValue: {
        items: items.map((i) => i.label),
        recipientEmail,
        hasPersonalMessage: !!message,
      },
      performedBy: user.email,
      performedByName: senderName,
    }).catch(() => {});

    return NextResponse.json({
      success: true,
      message: `Request sent to ${recipientEmail}`,
      itemsRequested: items.length,
    });
  } catch (error) {
    console.error("Error sending document request:", error);
    return NextResponse.json(
      { error: "Failed to send document request" },
      { status: 500 }
    );
  }
}
