import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import crypto from "crypto";
import { sendQuickAppConfirmation } from "@/lib/email";

const quickAppSubmitSchema = z.object({
  fullName: z.string().min(2, "Name is required"),
  email: z.string().email("Please enter a valid email"),
  phone: z.string().min(10, "Please enter a valid phone number"),
  loanType: z.string().min(1),
  propertyState: z.string().min(2, "Please select a state"),
  propertyValue: z.string().min(1, "Property value is required"),
  financingNeeded: z.string().min(1, "Financing amount is required"),
  experienceLevel: z.string().min(1),
  closingTimeline: z.string().min(1),
  utmSource: z.string().optional(),
  utmMedium: z.string().optional(),
  utmCampaign: z.string().optional(),
});

// In-memory store — will be replaced with database when Drizzle is configured
const quickApplications = new Map<string, any>();

export { quickApplications };

function generateId(): string {
  return "QA-" + crypto.randomBytes(4).toString("hex").toUpperCase();
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = quickAppSubmitSchema.parse(body);

    const id = generateId();
    const application = {
      id,
      ...validated,
      createdAt: new Date().toISOString(),
    };

    quickApplications.set(id, application);

    // Send confirmation email (fire and forget)
    sendQuickAppConfirmation({
      id,
      fullName: validated.fullName,
      email: validated.email,
      loanType: validated.loanType,
      propertyState: validated.propertyState,
      propertyValue: validated.propertyValue,
      financingNeeded: validated.financingNeeded,
    }).catch((err) => console.error("Failed to send quick app confirmation:", err));

    return NextResponse.json(
      { success: true, message: "Application received", id },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Error processing quick application:", error);
    if (error.name === "ZodError") {
      return NextResponse.json(
        { success: false, message: error.errors?.[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Failed to process application" },
      { status: 500 }
    );
  }
}
