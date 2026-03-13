import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { quickApplications } from "../../route";

const quickAppOptionalSchema = z.object({
  entityName: z.string().optional(),
  propertyAddress: z.string().optional(),
  rehabBudget: z.string().optional(),
  monthlyRent: z.string().optional(),
  creditScoreRange: z.string().optional(),
});

export async function POST(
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

    const body = await request.json();
    const validated = quickAppOptionalSchema.parse(body);

    const updated = { ...application, ...validated };
    quickApplications.set(id, updated);

    return NextResponse.json({ success: true, message: "Additional info saved" });
  } catch (error: any) {
    console.error("Error saving optional fields:", error);
    if (error.name === "ZodError") {
      return NextResponse.json(
        { success: false, message: error.errors?.[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Failed to save additional info" },
      { status: 500 }
    );
  }
}
