import { NextRequest, NextResponse } from "next/server";
import { preapprovalApplications } from "../route";

// GET /api/preapproval/:id — retrieve application
export async function GET(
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

    return NextResponse.json({ success: true, application });
  } catch (error) {
    console.error("Error retrieving preapproval:", error);
    return NextResponse.json(
      { success: false, message: "Failed to retrieve application" },
      { status: 500 }
    );
  }
}

// PATCH /api/preapproval/:id — progressive save
export async function PATCH(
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
    const updated = {
      ...application,
      ...body,
      updatedAt: new Date().toISOString(),
    };

    preapprovalApplications.set(id, updated);

    return NextResponse.json({
      success: true,
      application: { id, currentStep: updated.currentStep, status: updated.status },
      message: "Application updated",
    });
  } catch (error) {
    console.error("Error updating preapproval:", error);
    return NextResponse.json(
      { success: false, message: "Failed to update application" },
      { status: 500 }
    );
  }
}
