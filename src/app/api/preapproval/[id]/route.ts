import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { preapprovalApplications } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

// GET /api/preapproval/:id — retrieve application
export async function GET(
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
    const body = await request.json();

    // Build update object from allowed fields
    const updateData: Record<string, any> = { updatedAt: new Date() };
    const allowedFields = [
      "firstName", "lastName", "email", "phone",
      "loanDetails", "propertyInfo", "entityInfo", "assets", "guarantors",
      "additionalComments", "termsAccepted", "currentStep", "status",
    ];
    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updateData[field] = body[field];
      }
    }

    const [updated] = await db
      .update(preapprovalApplications)
      .set(updateData)
      .where(eq(preapprovalApplications.id, id))
      .returning({
        id: preapprovalApplications.id,
        currentStep: preapprovalApplications.currentStep,
        status: preapprovalApplications.status,
      });

    if (!updated) {
      return NextResponse.json(
        { success: false, message: "Application not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      application: updated,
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
