import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { fullApplications } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { sendAdminNotification } from "@/lib/email";
import { logActivity } from "@/lib/db/audit";

// POST /api/full-application/:id/submit
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const [application] = await db
      .select()
      .from(fullApplications)
      .where(eq(fullApplications.id, id));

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

    await db
      .update(fullApplications)
      .set({
        status: "submitted",
        submittedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(fullApplications.id, id));

    // Log activity
    const guarantor = application.primaryGuarantor as any;
    logActivity({
      applicationId: id,
      activityType: "application_submitted",
      description: `Full application submitted by ${guarantor?.fullName || "Applicant"} — ${application.loanType}`,
      newValue: { loanType: application.loanType, certificationSigned: true, creditAuthSigned: true, signatureName: application.signatureName },
      performedBy: guarantor?.email || "applicant",
      performedByName: guarantor?.fullName || "Applicant",
    }).catch(() => {});

    // Send admin notification (non-blocking)
    const properties = application.properties as any[];
    const nameParts = (guarantor?.fullName || "").split(" ");
    sendAdminNotification({
      id,
      firstName: nameParts[0] || null,
      lastName: nameParts.slice(1).join(" ") || null,
      email: guarantor?.email || null,
      phone: guarantor?.phone || null,
      decision: null,
      score: null,
      decisionReason: null,
      loanDetails: { loanType: application.loanType || undefined },
      propertyInfo: properties?.[0] ? {
        address: properties[0].address,
        city: properties[0].city,
        state: properties[0].state,
        requestedLoanAmount: properties[0].financingNeeded,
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
