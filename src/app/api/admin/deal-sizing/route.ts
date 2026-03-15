import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/db/admin-auth";
import {
  classifyBorrower,
  sizeDeal,
  calculateDSCR,
  getDSCRLeverage,
  type LoanType,
  type TransactionType,
} from "@/lib/deal-sizing";

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();

  const {
    loanType = "fix_and_flip" as LoanType,
    transactionType = "purchase" as TransactionType,
    creditScore = 0,
    experience36mo = 0,
    asIsValue = 0,
    purchasePrice = 0,
    rehabBudget = 0,
    completedRehab = 0,
    arv = 0,
    // DSCR fields
    qualifyingMonthlyRent = 0,
    loanAmount = 0,
    interestRate = 0.08,
    annualTaxes = 0,
    annualInsurance = 0,
    monthlyHOA = 0,
  } = body;

  const borrower = classifyBorrower(creditScore, experience36mo);

  let dealSizing = null;
  let dscrResult = null;
  let dscrLeverage = null;

  if (loanType !== "dscr_rental" && (asIsValue > 0 || purchasePrice > 0)) {
    dealSizing = sizeDeal({
      loanType,
      transactionType,
      asIsValue: asIsValue || purchasePrice,
      purchasePrice,
      rehabBudget,
      completedRehab,
      arv,
      creditScore,
      experience36mo,
    });
  }

  if (loanType === "dscr_rental" && qualifyingMonthlyRent > 0 && loanAmount > 0) {
    dscrResult = calculateDSCR({
      qualifyingMonthlyRent,
      loanAmount,
      interestRate,
      annualTaxes,
      annualInsurance,
      monthlyHOA,
      creditScore,
    });

    dscrLeverage = getDSCRLeverage({
      creditScore,
      transactionType,
      dscr: dscrResult.dscr,
      unitCount: body.unitCount,
      isForeignNational: body.isForeignNational,
      isSTR: body.isSTR,
      isSection8: body.isSection8,
      isVacantRefi: body.isVacantRefi,
      upb: loanAmount,
    });
  }

  return NextResponse.json({
    success: true,
    borrower,
    dealSizing,
    dscr: dscrResult,
    dscrLeverage,
  });
}
