import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { preapprovalApplications, quickApplications } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { logActivity } from "@/lib/db/audit";

const startSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email(),
  phone: z.string().min(10),
  quickAppId: z.string().optional(),
  utmSource: z.string().optional(),
  utmMedium: z.string().optional(),
  utmCampaign: z.string().optional(),
});

// POST /api/preapproval — start a new application (Step 0)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = startSchema.parse(body);

    const [inserted] = await db
      .insert(preapprovalApplications)
      .values({
        firstName: validated.firstName,
        lastName: validated.lastName,
        email: validated.email,
        phone: validated.phone,
        status: "draft",
        currentStep: 1,
        utmSource: validated.utmSource,
        utmMedium: validated.utmMedium,
        utmCampaign: validated.utmCampaign,
      })
      .returning({ id: preapprovalApplications.id });

    // Log activity
    logActivity({
      applicationId: inserted.id,
      activityType: "application_started",
      description: `Pre-qualification application started by ${validated.firstName} ${validated.lastName}`,
      performedBy: validated.email,
      performedByName: `${validated.firstName} ${validated.lastName}`,
    }).catch(() => {});

    // Link back to quick app if prefilled
    if (validated.quickAppId) {
      await db
        .update(quickApplications)
        .set({ linkedPrequalId: inserted.id, updatedAt: new Date() })
        .where(eq(quickApplications.id, validated.quickAppId))
        .catch((err) => console.error("Failed to link quick app:", err));
    }

    return NextResponse.json(
      { success: true, id: inserted.id, message: "Application started" },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Error starting preapproval:", error);
    if (error.name === "ZodError") {
      return NextResponse.json(
        { success: false, message: error.errors?.[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Failed to start application" },
      { status: 500 }
    );
  }
}
