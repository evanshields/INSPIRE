import { NextRequest, NextResponse } from "next/server";
import { preapprovalApplications } from "../preapproval/route";
import { fullApplications } from "../full-application/route";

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
    const applications: any[] = [];

    // Search preapproval applications
    for (const [id, app] of preapprovalApplications) {
      if (app.email?.toLowerCase() === emailLower) {
        applications.push({
          id,
          firstName: app.firstName,
          lastName: app.lastName,
          email: app.email,
          status: app.status,
          decision: app.decision || null,
          loanType: app.loanDetails?.loanType || null,
          createdAt: app.createdAt,
        });
      }
    }

    // Search full applications
    for (const [id, app] of fullApplications) {
      if (app.primaryGuarantor?.email?.toLowerCase() === emailLower) {
        applications.push({
          id,
          firstName: null,
          lastName: null,
          email: app.primaryGuarantor.email,
          status: app.status,
          decision: null,
          loanType: app.loanType,
          createdAt: app.createdAt,
        });
      }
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
