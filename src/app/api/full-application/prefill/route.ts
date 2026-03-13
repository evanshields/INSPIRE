import { NextRequest, NextResponse } from "next/server";
import { preapprovalApplications } from "../../preapproval/route";

// Dynamic import to avoid circular deps at module level
async function getQuickApps() {
  const mod = await import("../../quick-apply/route");
  return mod.quickApplications;
}

// GET /api/full-application/prefill?ref=QA-xxx or ref=USDV-xxx
export async function GET(request: NextRequest) {
  try {
    const ref = request.nextUrl.searchParams.get("ref");
    if (!ref) {
      return NextResponse.json(
        { success: false, message: "Missing ref parameter" },
        { status: 400 }
      );
    }

    let prefillData: any = {};

    if (ref.startsWith("QA-")) {
      const quickApps = await getQuickApps();
      const qa = quickApps.get(ref);
      if (qa) {
        prefillData = {
          linkedQuickAppId: ref,
          primaryGuarantor: {
            fullName: qa.fullName || `${qa.firstName || ""} ${qa.lastName || ""}`.trim(),
            email: qa.email,
            phone: qa.phone,
          },
          loanType: qa.loanType || null,
          properties: qa.propertyState ? [{ state: qa.propertyState }] : [],
        };
      }
    } else if (ref.startsWith("USDV-")) {
      const prequal = preapprovalApplications.get(ref);
      if (prequal) {
        prefillData = {
          linkedPrequalId: ref,
          primaryGuarantor: {
            fullName: `${prequal.firstName || ""} ${prequal.lastName || ""}`.trim(),
            email: prequal.email,
            phone: prequal.phone,
          },
          entityInfo: prequal.entityInfo || {},
          loanType: prequal.loanType || prequal.loanDetails?.loanType || null,
          properties: prequal.properties || [],
        };
      }
    }

    return NextResponse.json({ success: true, prefillData });
  } catch (error) {
    console.error("Error fetching prefill data:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch prefill data" },
      { status: 500 }
    );
  }
}
