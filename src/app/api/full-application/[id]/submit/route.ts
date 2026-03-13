import { NextRequest, NextResponse } from "next/server";
import { fullApplications } from "../../route";
import { sendAdminNotification } from "@/lib/email";

// POST /api/full-application/:id/submit
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const application = fullApplications.get(id);

    if (!application) {
      return NextResponse.json(
        { success: false, message: "Application not found" },
        { status: 404 }
      );
    }

    if (application.status !== "draft") {
      return NextResponse.json(
        { success: false, message: "Application already submitted" },
        { status: 400 }
      );
    }

    if (!application.certificationSigned || !application.creditAuthSigned) {
      return NextResponse.json(
        { success: false, message: "Both certifications must be signed before submission" },
        { status: 400 }
      );
    }

    application.status = "submitted";
    application.submittedAt = new Date().toISOString();
    application.updatedAt = new Date().toISOString();
    fullApplications.set(id, application);

    // Send admin notification (non-blocking)
    const nameParts = (application.primaryGuarantor?.fullName || "").split(" ");
    sendAdminNotification({
      id,
      firstName: nameParts[0] || null,
      lastName: nameParts.slice(1).join(" ") || null,
      email: application.primaryGuarantor?.email || null,
      phone: application.primaryGuarantor?.phone || null,
      decision: null,
      score: null,
      decisionReason: null,
      loanDetails: { loanType: application.loanType },
      propertyInfo: application.properties?.[0] ? {
        address: application.properties[0].address,
        city: application.properties[0].city,
        state: application.properties[0].state,
        requestedLoanAmount: application.properties[0].financingNeeded,
      } : null,
      guarantors: null,
    }).catch((err) => console.error("Failed to send admin notification:", err));

    return NextResponse.json({
      success: true,
      message: "Application submitted successfully",
    });
  } catch (error) {
    console.error("Error submitting full application:", error);
    return NextResponse.json(
      { success: false, message: "Failed to submit application" },
      { status: 500 }
    );
  }
}
