import { NextRequest, NextResponse } from "next/server";
import { fullApplications } from "../route";

// GET /api/full-application/:id — retrieve application
export async function GET(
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

    // Mask SSN if present
    const masked = { ...application };
    if (masked.primaryGuarantor?.ssn) {
      masked.primaryGuarantor = {
        ...masked.primaryGuarantor,
        ssn: "***-**-" + masked.primaryGuarantor.ssn.slice(-4),
      };
    }
    if (masked.additionalGuarantors) {
      masked.additionalGuarantors = masked.additionalGuarantors.map((g: any) => ({
        ...g,
        ssn: g.ssn ? "***-**-" + g.ssn.slice(-4) : undefined,
      }));
    }

    return NextResponse.json({ success: true, application: masked });
  } catch (error) {
    console.error("Error retrieving full application:", error);
    return NextResponse.json(
      { success: false, message: "Failed to retrieve application" },
      { status: 500 }
    );
  }
}

// PATCH /api/full-application/:id — save progress
export async function PATCH(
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
        { success: false, message: "Cannot update submitted application" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const updated = {
      ...application,
      ...body,
      updatedAt: new Date().toISOString(),
    };

    fullApplications.set(id, updated);

    return NextResponse.json({
      success: true,
      message: "Application updated",
    });
  } catch (error) {
    console.error("Error updating full application:", error);
    return NextResponse.json(
      { success: false, message: "Failed to update application" },
      { status: 500 }
    );
  }
}
