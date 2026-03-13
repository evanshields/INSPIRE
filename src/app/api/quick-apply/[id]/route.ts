import { NextRequest, NextResponse } from "next/server";
import { quickApplications } from "../route";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const application = quickApplications.get(id);

    if (!application) {
      return NextResponse.json(
        { success: false, message: "Application not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, application });
  } catch (error) {
    console.error("Error retrieving quick application:", error);
    return NextResponse.json(
      { success: false, message: "Failed to retrieve application" },
      { status: 500 }
    );
  }
}
