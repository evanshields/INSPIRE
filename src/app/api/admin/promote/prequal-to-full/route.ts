import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { preapprovalApplications, fullApplications, deals } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { getAuthUser } from "@/lib/db/admin-auth";
import { logActivity } from "@/lib/db/audit";

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { prequalId } = await request.json();
    if (!prequalId) {
      return NextResponse.json({ error: "prequalId is required" }, { status: 400 });
    }

    const [prequal] = await db
      .select()
      .from(preapprovalApplications)
      .where(eq(preapprovalApplications.id, prequalId));

    if (!prequal) {
      return NextResponse.json({ error: "Pre-qualification application not found" }, { status: 404 });
    }

    const loanDetails = (prequal.loanDetails || {}) as Record<string, unknown>;
    const propertyInfo = (prequal.propertyInfo || {}) as Record<string, unknown>;
    const entityInfo = (prequal.entityInfo || {}) as Record<string, unknown>;
    const guarantors = (prequal.guarantors || []) as Record<string, unknown>[];

    let primaryGuarantor: Record<string, unknown>;
    if (guarantors.length > 0) {
      primaryGuarantor = guarantors[0];
    } else {
      primaryGuarantor = {
        fullName: `${prequal.firstName || ""} ${prequal.lastName || ""}`.trim(),
        email: prequal.email,
        phone: prequal.phone,
      };
    }

    const newFullAppId = `USDV-FA-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

    await db.insert(fullApplications).values({
      id: newFullAppId,
      loanType: (loanDetails.loanType as string) || "",
      primaryGuarantor,
      entityInfo,
      properties: [
        {
          propertyAddress: propertyInfo.propertyAddress || "",
          city: propertyInfo.propertyCity || "",
          state: propertyInfo.propertyState || "",
          zip: propertyInfo.propertyZip || "",
          purchasePrice: loanDetails.purchasePrice || "",
          afterRepairValue: loanDetails.afterRepairValue || "",
        },
      ],
      linkedPrequalId: prequalId,
      status: "draft",
    });

    await logActivity({
      applicationId: prequalId,
      activityType: "promoted",
      description: `Pre-qualification promoted to full application ${newFullAppId}`,
      newValue: { linkedFullAppId: newFullAppId },
      performedBy: user.email,
      performedByName: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email,
    });

    await logActivity({
      applicationId: newFullAppId,
      activityType: "created",
      description: `Full application created from pre-qualification ${prequalId}`,
      newValue: { promotedFrom: prequalId },
      performedBy: user.email,
      performedByName: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email,
    });

    // Update pipeline deal — link full app + advance to application stage
    db.update(deals)
      .set({
        fullAppId: newFullAppId,
        pipelineStage: "application",
        stageEnteredAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(deals.prequalId, prequalId))
      .catch((err) => console.error("Failed to update pipeline deal:", err));

    return NextResponse.json({ success: true, id: newFullAppId });
  } catch (error) {
    console.error("Error promoting prequal to full application:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
