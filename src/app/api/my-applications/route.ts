import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { quickApplications, preapprovalApplications, fullApplications } from "@/lib/db/schema";
import { eq, sql } from "drizzle-orm";

// GET /api/my-applications?email=xxx — lookup applications by email
export async function GET(request: NextRequest) {
  try {
    const email = request.nextUrl.searchParams.get("email");
    if (!email) {
      return NextResponse.json(
        { success: false, message: "Email parameter required" },
        { status: 400 }
      );
    }

    const emailLower = email.toLowerCase();

    // Search quick applications
    const quickApps = await db
      .select({
        id: quickApplications.id,
        fullName: quickApplications.fullName,
        email: quickApplications.email,
        status: quickApplications.status,
        decision: quickApplications.decision,
        loanType: quickApplications.loanType,
        createdAt: quickApplications.createdAt,
      })
      .from(quickApplications)
      .where(eq(sql`LOWER(${quickApplications.email})`, emailLower));

    // Search preapproval applications
    const preapprovals = await db
      .select({
        id: preapprovalApplications.id,
        firstName: preapprovalApplications.firstName,
        lastName: preapprovalApplications.lastName,
        email: preapprovalApplications.email,
        status: preapprovalApplications.status,
        decision: preapprovalApplications.decision,
        loanDetails: preapprovalApplications.loanDetails,
        createdAt: preapprovalApplications.createdAt,
      })
      .from(preapprovalApplications)
      .where(eq(sql`LOWER(${preapprovalApplications.email})`, emailLower));

    // Search full applications by guarantor email (stored in JSONB)
    const fullApps = await db
      .select({
        id: fullApplications.id,
        status: fullApplications.status,
        loanType: fullApplications.loanType,
        primaryGuarantor: fullApplications.primaryGuarantor,
        createdAt: fullApplications.createdAt,
      })
      .from(fullApplications)
      .where(eq(sql`LOWER(${fullApplications.primaryGuarantor}->>'email')`, emailLower));

    const applications: any[] = [];

    for (const app of quickApps) {
      const nameParts = app.fullName?.split(" ") || [];
      applications.push({
        id: app.id,
        firstName: nameParts[0] || null,
        lastName: nameParts.slice(1).join(" ") || null,
        email: app.email,
        status: app.status,
        decision: app.decision || null,
        loanType: app.loanType,
        type: "Quick Application",
        createdAt: app.createdAt,
      });
    }

    for (const app of preapprovals) {
      const loanDetails = app.loanDetails as any;
      applications.push({
        id: app.id,
        firstName: app.firstName,
        lastName: app.lastName,
        email: app.email,
        status: app.status,
        decision: app.decision || null,
        loanType: loanDetails?.loanType || null,
        type: "Pre-Qualification",
        createdAt: app.createdAt,
      });
    }

    for (const app of fullApps) {
      const guarantor = app.primaryGuarantor as any;
      applications.push({
        id: app.id,
        firstName: guarantor?.fullName?.split(" ")[0] || null,
        lastName: guarantor?.fullName?.split(" ").slice(1).join(" ") || null,
        email: guarantor?.email,
        status: app.status,
        decision: null,
        loanType: app.loanType,
        type: "Full Application",
        createdAt: app.createdAt,
      });
    }

    // Sort by date descending
    applications.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return NextResponse.json({ success: true, applications });
  } catch (error) {
    console.error("Error looking up applications:", error);
    return NextResponse.json(
      { success: false, message: "Failed to look up applications" },
      { status: 500 }
    );
  }
}
