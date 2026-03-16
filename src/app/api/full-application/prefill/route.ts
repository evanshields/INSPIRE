import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { quickApplications, preapprovalApplications } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

function inferTransactionType(purchaseDate: string | null | undefined): "purchase" | "refinance" {
  if (!purchaseDate) return "purchase";
  const d = new Date(purchaseDate);
  if (isNaN(d.getTime())) return "purchase";
  return d < new Date() ? "refinance" : "purchase";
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
      const [qa] = await db
        .select()
        .from(quickApplications)
        .where(eq(quickApplications.id, ref));

      if (qa) {
        // Build property from quick app data
        const property: any = {};
        if (qa.propertyAddress) property.address = qa.propertyAddress;
        if (qa.propertyAddress2) property.address2 = qa.propertyAddress2;
        if (qa.propertyCity) property.city = qa.propertyCity;
        if (qa.propertyState) property.state = qa.propertyState;
        if (qa.propertyZip) property.zip = qa.propertyZip;
        if (qa.propertyValue) property.purchasePrice = qa.propertyValue;
        if (qa.financingNeeded) property.financingNeeded = qa.financingNeeded;
        if (qa.rehabBudget) property.rehabBudget = qa.rehabBudget;
        if (qa.monthlyRent) property.monthlyRent = qa.monthlyRent;

        prefillData = {
          linkedQuickAppId: ref,
          primaryGuarantor: {
            fullName: qa.fullName,
            email: qa.email,
            phone: qa.phone,
          },
          entityInfo: qa.entityName ? { entityName: qa.entityName } : {},
          loanType: qa.loanType || null,
          transactionType: "purchase",
          properties: Object.keys(property).length > 0 ? [property] : [],
        };
      }
    } else if (ref.startsWith("USDV-")) {
      const [prequal] = await db
        .select()
        .from(preapprovalApplications)
        .where(eq(preapprovalApplications.id, ref));

      if (prequal) {
        const loanDetails = prequal.loanDetails as any;
        const propertyInfo = prequal.propertyInfo as any;

        // Build property from prequal propertyInfo
        const property: any = {};
        if (propertyInfo) {
          if (propertyInfo.address) property.address = propertyInfo.address;
          if (propertyInfo.city) property.city = propertyInfo.city;
          if (propertyInfo.state) property.state = propertyInfo.state;
          if (propertyInfo.zipCode) property.zip = propertyInfo.zipCode;
          if (propertyInfo.purchasePrice) property.purchasePrice = propertyInfo.purchasePrice;
          if (propertyInfo.currentValue) property.arv = propertyInfo.currentValue;
          if (propertyInfo.requestedLoanAmount) property.financingNeeded = propertyInfo.requestedLoanAmount;
          if (propertyInfo.monthlyRentalIncome) property.monthlyRent = propertyInfo.monthlyRentalIncome;
        }

        // Build guarantor from prequal guarantors
        const guarantors = prequal.guarantors as any;
        const primaryGuarantor: any = {
          fullName: `${prequal.firstName || ""} ${prequal.lastName || ""}`.trim(),
          email: prequal.email,
          phone: prequal.phone,
        };
        if (Array.isArray(guarantors) && guarantors.length > 0) {
          const g = guarantors[0];
          if (g.creditScore) primaryGuarantor.creditScore = g.creditScore;
        }

        prefillData = {
          linkedPrequalId: ref,
          primaryGuarantor,
          entityInfo: prequal.entityInfo || {},
          loanType: loanDetails?.loanType || null,
          transactionType: inferTransactionType(propertyInfo?.purchaseDate),
          properties: Object.keys(property).length > 0 ? [property] : [],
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
