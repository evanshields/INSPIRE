import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { quickApplications, preapprovalApplications, deals } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { getAuthUser } from "@/lib/db/admin-auth";
import { logActivity } from "@/lib/db/audit";

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { quickAppId } = await request.json();
    if (!quickAppId) {
      return NextResponse.json({ error: "quickAppId is required" }, { status: 400 });
    }

    const [quickApp] = await db
      .select()
      .from(quickApplications)
      .where(eq(quickApplications.id, quickAppId));

    if (!quickApp) {
      return NextResponse.json({ error: "Quick application not found" }, { status: 404 });
    }

    if (quickApp.linkedPrequalId) {
      return NextResponse.json(
        { error: "This quick application has already been promoted to pre-qualification" },
        { status: 409 }
      );
    }

    const fullName = quickApp.fullName || "";
    const spaceIndex = fullName.indexOf(" ");
    const firstName = spaceIndex > -1 ? fullName.slice(0, spaceIndex) : fullName;
    const lastName = spaceIndex > -1 ? fullName.slice(spaceIndex + 1) : "";

    const newPrequalId = `USDV-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

    await db.insert(preapprovalApplications).values({
      id: newPrequalId,
      firstName,
      lastName,
      email: quickApp.email,
      phone: quickApp.phone,
      loanDetails: {
        loanType: quickApp.loanType,
        loanAmount: quickApp.financingNeeded,
        purchasePrice: quickApp.propertyValue,
        rehabBudget: quickApp.rehabBudget,
        afterRepairValue: "",
      },
      propertyInfo: {
        propertyAddress: quickApp.propertyAddress,
        propertyCity: quickApp.propertyCity,
        propertyState: quickApp.propertyState,
        propertyZip: quickApp.propertyZip,
      },
      entityInfo: {
        entityName: quickApp.entityName,
      },
      guarantors: [
        {
          fullName: quickApp.fullName,
          email: quickApp.email,
          phone: quickApp.phone,
          creditScore: quickApp.creditScoreRange,
          experienceLevel: quickApp.experienceLevel,
        },
      ],
      status: "submitted",
      currentStep: 6,
    });

    await db
      .update(quickApplications)
      .set({ linkedPrequalId: newPrequalId })
      .where(eq(quickApplications.id, quickAppId));

    await logActivity({
      applicationId: quickAppId,
      activityType: "promoted",
      description: `Quick application promoted to pre-qualification ${newPrequalId}`,
      newValue: { linkedPrequalId: newPrequalId },
      performedBy: user.email,
      performedByName: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email,
    });

    await logActivity({
      applicationId: newPrequalId,
      activityType: "created",
      description: `Pre-qualification created from quick application ${quickAppId}`,
      newValue: { promotedFrom: quickAppId },
      performedBy: user.email,
      performedByName: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email,
    });

    // Update pipeline deal — link prequal
    db.update(deals)
      .set({
        prequalId: newPrequalId,
        updatedAt: new Date(),
      })
      .where(eq(deals.quickAppId, quickAppId))
      .catch((err) => console.error("Failed to update pipeline deal:", err));

    return NextResponse.json({ success: true, id: newPrequalId });
  } catch (error) {
    console.error("Error promoting quick app to prequal:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
