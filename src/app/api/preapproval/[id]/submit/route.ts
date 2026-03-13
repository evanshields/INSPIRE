import { NextRequest, NextResponse } from "next/server";
import { preapprovalApplications } from "../../route";
import { scoreApplication } from "@/lib/scoring";
import { sendAdminNotification, sendBorrowerConfirmation } from "@/lib/email";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const application = preapprovalApplications.get(id);

    if (!application) {
      return NextResponse.json(
        { success: false, message: "Application not found" },
        { status: 404 }
      );
    }

    const body = await request.json();

    // Merge submission data
    const merged = {
      ...application,
      ...body,
      status: "submitted",
      termsAccepted: "true",
      updatedAt: new Date().toISOString(),
    };

    // Calculate decision using scoring engine
    const scoringResult = scoreApplication({
      loanDetails: body.loanDetails,
      propertyInfo: body.propertyInfo,
      assets: body.assets,
      guarantors: body.guarantors,
    });

    merged.decision = scoringResult.decision;
    merged.score = scoringResult.score;
    merged.decisionReason = scoringResult.reasons.join("; ");

    preapprovalApplications.set(id, merged);

    // Send notification emails (fire and forget)
    sendAdminNotification(merged).catch((err) =>
      console.error("Failed to send admin notification:", err)
    );
    sendBorrowerConfirmation(merged).catch((err) =>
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
