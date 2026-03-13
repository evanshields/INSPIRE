import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { quickApplications } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const [application] = await db
      .select()
      .from(quickApplications)
      .where(eq(quickApplications.id, id));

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
