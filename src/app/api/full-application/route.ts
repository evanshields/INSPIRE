import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { fullApplications } from "@/lib/db/schema";
import { logActivity } from "@/lib/db/audit";

const createSchema = z.object({
  loanType: z.string().min(1),
  transactionType: z.string().optional(),
  linkedPrequalId: z.string().optional(),
  linkedQuickAppId: z.string().optional(),
});

// POST /api/full-application — create a new full application
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = createSchema.parse(body);

    const [inserted] = await db
      .insert(fullApplications)
      .values({
        loanType: validated.loanType,
        linkedPrequalId: validated.linkedPrequalId || null,
        linkedQuickAppId: validated.linkedQuickAppId || null,
        status: "draft",
        currentSection: 0,
      })
      .returning({ id: fullApplications.id });

    // Log activity
    logActivity({
      applicationId: inserted.id,
      activityType: "application_started",
      description: `Full application started — ${validated.loanType}`,
      newValue: { loanType: validated.loanType, linkedPrequalId: validated.linkedPrequalId, linkedQuickAppId: validated.linkedQuickAppId },
      performedBy: "applicant",
      performedByName: "Applicant",
    }).catch(() => {});

    return NextResponse.json(
      { success: true, application: { id: inserted.id }, message: "Application created" },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Error creating full application:", error);
    if (error.name === "ZodError") {
      return NextResponse.json(
        { success: false, message: error.errors?.[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Failed to create application" },
      { status: 500 }
    );
  }
}
