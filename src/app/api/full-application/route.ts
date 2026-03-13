import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import crypto from "crypto";

// In-memory store — will be replaced with database when Drizzle is configured
const fullApplications = new Map<string, any>();

export { fullApplications };

function generateId(): string {
  return "FA-" + crypto.randomBytes(4).toString("hex").toUpperCase();
}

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

    const id = generateId();
    const application = {
      id,
      loanType: validated.loanType,
      transactionType: validated.transactionType || null,
      linkedPrequalId: validated.linkedPrequalId || null,
      linkedQuickAppId: validated.linkedQuickAppId || null,
      status: "draft",
      currentSection: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    fullApplications.set(id, application);

    return NextResponse.json(
      { success: true, application: { id }, message: "Application created" },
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
