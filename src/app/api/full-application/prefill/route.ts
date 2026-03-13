import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { quickApplications, preapprovalApplications } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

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
      const [qa] = await db
        .select()
        .from(quickApplications)
        .where(eq(quickApplications.id, ref));

      if (qa) {
        prefillData = {
          linkedQuickAppId: ref,
          primaryGuarantor: {
            fullName: qa.fullName,
            email: qa.email,
            phone: qa.phone,
          },
          loanType: qa.loanType || null,
          properties: qa.propertyState ? [{ state: qa.propertyState }] : [],
        };
      }
    } else if (ref.startsWith("USDV-")) {
      const [prequal] = await db
        .select()
        .from(preapprovalApplications)
        .where(eq(preapprovalApplications.id, ref));

      if (prequal) {
        const loanDetails = prequal.loanDetails as any;
        prefillData = {
          linkedPrequalId: ref,
          primaryGuarantor: {
            fullName: `${prequal.firstName || ""} ${prequal.lastName || ""}`.trim(),
            email: prequal.email,
            phone: prequal.phone,
          },
          entityInfo: prequal.entityInfo || {},
          loanType: loanDetails?.loanType || null,
          properties: [],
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
