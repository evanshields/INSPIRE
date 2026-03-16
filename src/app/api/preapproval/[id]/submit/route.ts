import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { preapprovalApplications } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { scoreApplication } from "@/lib/scoring";
import { sendAdminNotification, sendBorrowerConfirmation } from "@/lib/email";
import { logActivity } from "@/lib/db/audit";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const [application] = await db
      .select()
      .from(preapprovalApplications)
      .where(eq(preapprovalApplications.id, id));

    if (!application) {
      return NextResponse.json(
        { success: false, message: "Application not found" },
        { status: 404 }
      );
    }

    const body = await request.json();

    // Calculate decision using scoring engine
    const scoringResult = scoreApplication({
      loanDetails: body.loanDetails,
      propertyInfo: body.propertyInfo,
      assets: body.assets,
      guarantors: body.guarantors,
    });

    // Merge and save
    const [updated] = await db
      .update(preapprovalApplications)
      .set({
        loanDetails: body.loanDetails,
        propertyInfo: body.propertyInfo,
        entityInfo: body.entityInfo,
        assets: body.assets,
        guarantors: body.guarantors,
        additionalComments: body.additionalComments,
        status: "submitted",
        termsAccepted: "true",
        decision: scoringResult.decision,
        score: scoringResult.score,
        decisionReason: scoringResult.reasons.join("; "),
        updatedAt: new Date(),
      })
      .where(eq(preapprovalApplications.id, id))
      .returning();

    // Log activity
    logActivity({
      applicationId: id,
      activityType: "application_submitted",
      description: `Pre-qualification submitted — Score: ${scoringResult.score}, Decision: ${scoringResult.decision}`,
      newValue: { score: scoringResult.score, decision: scoringResult.decision, reasons: scoringResult.reasons },
      performedBy: application.email || undefined,
      performedByName: `${application.firstName || ""} ${application.lastName || ""}`.trim() || undefined,
    }).catch(() => {});

    // Send notification emails (fire and forget)
    sendAdminNotification(updated as any).catch((err) =>
      console.error("Failed to send admin notification:", err)
    );
    sendBorrowerConfirmation(updated as any).catch((err) =>
      console.error("Failed to send borrower confirmation:", err)
    );

    return NextResponse.json({
      success: true,
      id,
      decision: scoringResult.decision,
      score: scoringResult.score,
      reasons: scoringResult.reasons,
      message: "Application submitted successfully",
    });
  } catch (error) {
    console.error("Error submitting preapproval:", error);
    return NextResponse.json(
      { success: false, message: "Failed to submit application" },
      { status: 500 }
    );
  }
}
