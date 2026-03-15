import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { quickApplications } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

const quickAppOptionalSchema = z.object({
  entityName: z.string().optional(),
  propertyAddress: z.string().optional(),
  propertyAddress2: z.string().optional(),
  propertyCity: z.string().optional(),
  propertyZip: z.string().optional(),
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
    const body = await request.json();
    const validated = quickAppOptionalSchema.parse(body);

    const updateData: Record<string, any> = { updatedAt: new Date() };
    if (validated.entityName !== undefined) updateData.entityName = validated.entityName;
    if (validated.propertyAddress !== undefined) updateData.propertyAddress = validated.propertyAddress;
    if (validated.propertyAddress2 !== undefined) updateData.propertyAddress2 = validated.propertyAddress2;
    if (validated.propertyCity !== undefined) updateData.propertyCity = validated.propertyCity;
    if (validated.propertyZip !== undefined) updateData.propertyZip = validated.propertyZip;
    if (validated.rehabBudget !== undefined) updateData.rehabBudget = validated.rehabBudget;
    if (validated.monthlyRent !== undefined) updateData.monthlyRent = validated.monthlyRent;
    if (validated.creditScoreRange !== undefined) updateData.creditScoreRange = validated.creditScoreRange;

    const [updated] = await db
      .update(quickApplications)
      .set(updateData)
      .where(eq(quickApplications.id, id))
      .returning({ id: quickApplications.id });

    if (!updated) {
      return NextResponse.json(
        { success: false, message: "Application not found" },
        { status: 404 }
      );
    }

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
