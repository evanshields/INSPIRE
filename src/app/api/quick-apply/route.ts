import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { quickApplications, deals } from "@/lib/db/schema";
import { sendQuickAppConfirmation } from "@/lib/email";
import { logActivity } from "@/lib/db/audit";
import { scoreQuickApp } from "@/lib/scoring";

const quickAppSubmitSchema = z.object({
  fullName: z.string().min(2, "Name is required"),
  email: z.string().email("Please enter a valid email"),
  phone: z.string().min(10, "Please enter a valid phone number"),
  loanType: z.string().min(1),
  propertyState: z.string().min(2, "Please select a state"),
  propertyValue: z.string().min(1, "Property value is required"),
  financingNeeded: z.string().min(1, "Financing amount is required"),
  constructionBudget: z.string().optional(),
  arv: z.string().optional(),
  monthlyRent: z.string().optional(),
  estimatedInsurance: z.string().optional(),
  monthlyHoa: z.string().optional(),
  experienceLevel: z.string().min(1),
  creditScoreRange: z.string().optional(),
  closingTimeline: z.string().min(1),
  utmSource: z.string().optional(),
  utmMedium: z.string().optional(),
  utmCampaign: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = quickAppSubmitSchema.parse(body);

    // Run light scoring
    const { decision, score } = scoreQuickApp({
      loanType: validated.loanType,
      propertyValue: validated.propertyValue,
      financingNeeded: validated.financingNeeded,
      arv: validated.arv,
      creditScoreRange: validated.creditScoreRange,
      experienceLevel: validated.experienceLevel,
    });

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
        constructionBudget: validated.constructionBudget || null,
        arv: validated.arv || null,
        monthlyRent: validated.monthlyRent || null,
        estimatedInsurance: validated.estimatedInsurance || null,
        monthlyHoa: validated.monthlyHoa || null,
        experienceLevel: validated.experienceLevel,
        creditScoreRange: validated.creditScoreRange || null,
        closingTimeline: validated.closingTimeline,
        score,
        decision,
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
      newValue: { loanType: validated.loanType, propertyState: validated.propertyState, financingNeeded: validated.financingNeeded, score, decision },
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
      { success: true, message: "Application received", id, score, decision },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error("Error processing quick application:", error);
    if (error && typeof error === "object" && "name" in error && error.name === "ZodError") {
      const zodErr = error as { errors?: { message?: string }[] };
      return NextResponse.json(
        { success: false, message: zodErr.errors?.[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Failed to process application" },
      { status: 500 }
    );
  }
}
