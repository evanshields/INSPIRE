import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import crypto from "crypto";

// In-memory store — will be replaced with database when Drizzle is configured
const preapprovalApplications = new Map<string, any>();

export { preapprovalApplications };

function generateId(): string {
  return "USDV-" + crypto.randomBytes(4).toString("hex").toUpperCase();
}

const startSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email(),
  phone: z.string().min(10),
  quickAppId: z.string().optional(),
  utmSource: z.string().optional(),
  utmMedium: z.string().optional(),
  utmCampaign: z.string().optional(),
});

// POST /api/preapproval — start a new application (Step 0)
// Also aliased as /api/preapproval/start via rewrite
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = startSchema.parse(body);

    const id = generateId();
    const application = {
      id,
      firstName: validated.firstName,
      lastName: validated.lastName,
      email: validated.email,
      phone: validated.phone,
      status: "draft",
      currentStep: 1,
      linkedQuickAppId: validated.quickAppId || null,
      utmSource: validated.utmSource,
      utmMedium: validated.utmMedium,
      utmCampaign: validated.utmCampaign,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    preapprovalApplications.set(id, application);

    return NextResponse.json(
      { success: true, id, message: "Application started" },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Error starting preapproval:", error);
    if (error.name === "ZodError") {
      return NextResponse.json(
        { success: false, message: error.errors?.[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Failed to start application" },
      { status: 500 }
    );
  }
}
