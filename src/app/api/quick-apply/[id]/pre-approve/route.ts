import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { quickApplications } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { encrypt } from "@/lib/encryption";
import { logActivity } from "@/lib/db/audit";
import { scoreQuickApp } from "@/lib/scoring";

const preApproveSchema = z.object({
  ssn: z.string().min(9, "SSN is required"),
  dob: z.string().min(1, "Date of birth is required"),
  guarantorAddress: z.string().min(1, "Home address is required"),
  guarantorCity: z.string().optional(),
  guarantorState: z.string().optional(),
  guarantorZip: z.string().optional(),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const validated = preApproveSchema.parse(body);

    // Look up the existing application for rescoring
    const [app] = await db
      .select()
      .from(quickApplications)
      .where(eq(quickApplications.id, id));

    if (!app) {
      return NextResponse.json(
        { success: false, message: "Application not found" },
        { status: 404 }
      );
    }

    // Encrypt SSN before storing
    const encryptedSSN = encrypt(validated.ssn.replace(/\D/g, ""));

    // Rescore with all available data
    const { decision, score } = scoreQuickApp({
      loanType: app.loanType,
      propertyValue: app.propertyValue,
      financingNeeded: app.financingNeeded,
      arv: app.arv || undefined,
      creditScoreRange: app.creditScoreRange || undefined,
      experienceLevel: app.experienceLevel,
    });

    // Map score decision to pre-approval language
    let preApprovalDecision: string;
    if (decision === "pre_qualified") {
      preApprovalDecision = "approved";
    } else if (decision === "needs_review") {
      preApprovalDecision = "in_review";
    } else {
      preApprovalDecision = "not_approved";
    }

    // Update the application with PII + pre-approval decision
    await db
      .update(quickApplications)
      .set({
        ssn: encryptedSSN,
        dob: validated.dob,
        guarantorAddress: validated.guarantorAddress,
        guarantorCity: validated.guarantorCity || null,
        guarantorState: validated.guarantorState || null,
        guarantorZip: validated.guarantorZip || null,
        preApprovalDecision,
        score,
        decision: preApprovalDecision,
        updatedAt: new Date(),
      })
      .where(eq(quickApplications.id, id));

    logActivity({
      applicationId: id,
      activityType: "pre_approval_completed",
      description: `Pre-approval completed: ${preApprovalDecision}`,
      newValue: { preApprovalDecision, score },
      performedBy: app.email,
      performedByName: app.fullName,
    }).catch(() => {});

    return NextResponse.json({
      success: true,
      decision: preApprovalDecision,
      score,
    });
  } catch (error: unknown) {
    console.error("Error processing pre-approval:", error);
    if (error && typeof error === "object" && "name" in error && error.name === "ZodError") {
      const zodErr = error as { errors?: { message?: string }[] };
      return NextResponse.json(
        { success: false, message: zodErr.errors?.[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Failed to process pre-approval" },
      { status: 500 }
    );
  }
}
