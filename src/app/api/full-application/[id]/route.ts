import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { fullApplications } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

// GET /api/full-application/:id — retrieve application
export async function GET(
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

    // Mask SSN if present
    const masked = { ...application };
    const guarantor = masked.primaryGuarantor as any;
    if (guarantor?.ssn) {
      masked.primaryGuarantor = {
        ...guarantor,
        ssn: "***-**-" + guarantor.ssn.slice(-4),
      };
    }
    const addlGuarantors = masked.additionalGuarantors as any[];
    if (addlGuarantors) {
      masked.additionalGuarantors = addlGuarantors.map((g: any) => ({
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

    // Check current status
    const [existing] = await db
      .select({ status: fullApplications.status })
      .from(fullApplications)
      .where(eq(fullApplications.id, id));

    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Application not found" },
        { status: 404 }
      );
    }

    if (existing.status !== "draft") {
      return NextResponse.json(
        { success: false, message: "Cannot update submitted application" },
        { status: 400 }
      );
    }

    const body = await request.json();

    // Build update — only set known columns
    const updateData: Record<string, any> = { updatedAt: new Date() };
    const allowedFields = [
      "loanType", "currentSection", "entityInfo", "ownershipStructure",
      "primaryGuarantor", "additionalGuarantors", "backgroundAnswers",
      "financialStatement", "financialStatementFile", "experience",
      "sreoOwned", "sreoSold", "trackRecordFile", "properties",
      "scopeOfWork", "scopeOfWorkFiles", "thirdPartyContacts", "documents",
      "certificationSigned", "creditAuthSigned", "signatureName", "signatureDate",
    ];
    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updateData[field] = body[field];
      }
    }

    await db
      .update(fullApplications)
      .set(updateData)
      .where(eq(fullApplications.id, id));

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
