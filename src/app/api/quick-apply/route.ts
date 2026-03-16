import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { quickApplications, deals } from "@/lib/db/schema";
import { sendQuickAppConfirmation } from "@/lib/email";
import { logActivity } from "@/lib/db/audit";

const quickAppSubmitSchema = z.object({
  fullName: z.string().min(2, "Name is required"),
  email: z.string().email("Please enter a valid email"),
  phone: z.string().min(10, "Please enter a valid phone number"),
  loanType: z.string().min(1),
  propertyState: z.string().min(2, "Please select a state"),
  propertyValue: z.string().min(1, "Property value is required"),
  financingNeeded: z.string().min(1, "Financing amount is required"),
  experienceLevel: z.string().min(1),
  closingTimeline: z.string().min(1),
  utmSource: z.string().optional(),
  utmMedium: z.string().optional(),
  utmCampaign: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = quickAppSubmitSchema.parse(body);

    const [inserted] = await db
      .insert(quickApplications)
      .values({
        fullName: validated.fullName,
        email: validated.email,
        phone: validated.phone,
        loanType: validated.loanType,
        propertyState: validated.propertyState,
        propertyValue: validated.propertyValue,
        financingNeeded: validated.financingNeeded,
        experienceLevel: validated.experienceLevel,
        closingTimeline: validated.closingTimeline,
        utmSource: validated.utmSource,
        utmMedium: validated.utmMedium,
        utmCampaign: validated.utmCampaign,
      })
      .returning({ id: quickApplications.id });

    const id = inserted.id;

    // Log activity
    logActivity({
      applicationId: id,
      activityType: "application_submitted",
      description: `Quick application submitted by ${validated.fullName}`,
      newValue: { loanType: validated.loanType, propertyState: validated.propertyState, financingNeeded: validated.financingNeeded },
      performedBy: validated.email,
      performedByName: validated.fullName,
    }).catch(() => {});

    // Create pipeline deal
    const loanTypeLabels: Record<string, string> = {
      fix_and_flip: "Fix & Flip",
      bridge: "Bridge Loan",
      ground_up: "Ground-Up Construction",
      dscr_rental: "DSCR Rental",
    };
    db.insert(deals)
      .values({
        quickAppId: id,
        pipelineStage: "prospect",
        stageHistory: [{ stage: "prospect", enteredAt: new Date().toISOString() }],
        borrowerName: validated.fullName,
        borrowerEmail: validated.email,
        loanType: loanTypeLabels[validated.loanType] || validated.loanType,
        loanAmount: validated.financingNeeded,
        propertyState: validated.propertyState,
      })
      .catch((err) => console.error("Failed to create pipeline deal:", err));

    // Send confirmation email (fire and forget)
    sendQuickAppConfirmation({
      id,
      fullName: validated.fullName,
      email: validated.email,
      loanType: validated.loanType,
      propertyState: validated.propertyState,
      propertyValue: validated.propertyValue,
      financingNeeded: validated.financingNeeded,
    }).catch((err) => console.error("Failed to send quick app confirmation:", err));

    return NextResponse.json(
      { success: true, message: "Application received", id },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Error processing quick application:", error);
    if (error.name === "ZodError") {
      return NextResponse.json(
        { success: false, message: error.errors?.[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Failed to process application" },
      { status: 500 }
    );
  }
}
