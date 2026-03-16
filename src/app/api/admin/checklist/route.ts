import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/db/admin-auth";
import { db } from "@/lib/db";
import { checklistItems } from "@/lib/db/schema";
import { eq, asc } from "drizzle-orm";
import { initializeChecklist, autoLinkDocuments } from "@/lib/checklist";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const dealId = request.nextUrl.searchParams.get("dealId");
  const dealType = request.nextUrl.searchParams.get("dealType") || "full";
  const loanType = request.nextUrl.searchParams.get("loanType");

  if (!dealId) {
    return NextResponse.json({ error: "dealId is required" }, { status: 400 });
  }

  try {
    // Auto-initialize if no items exist
    const existing = await db
      .select({ id: checklistItems.id })
      .from(checklistItems)
      .where(eq(checklistItems.dealId, dealId))
      .limit(1);

    if (existing.length === 0) {
      await initializeChecklist(dealId, dealType, loanType);
      // Auto-link any existing uploaded documents
      await autoLinkDocuments(dealId);
    }

    // Fetch all items
    const items = await db
      .select()
      .from(checklistItems)
      .where(eq(checklistItems.dealId, dealId))
      .orderBy(asc(checklistItems.sortOrder));

    // Compute summary
    const borrowerItems = items.filter((i) => i.source === "borrower");
    const internalItems = items.filter((i) => i.source === "internal");
    const borrowerRequired = borrowerItems.filter((i) => i.required);
    const internalRequired = internalItems.filter((i) => i.required);

    const summary = {
      borrower: {
        total: borrowerItems.length,
        required: borrowerRequired.length,
        received: borrowerRequired.filter((i) => i.status !== "missing" && i.status !== "requested").length,
        missing: borrowerRequired.filter((i) => i.status === "missing" || i.status === "requested").length,
      },
      internal: {
        total: internalItems.length,
        required: internalRequired.length,
        received: internalRequired.filter((i) => i.status !== "missing" && i.status !== "not_ordered").length,
        missing: internalRequired.filter((i) => i.status === "missing" || i.status === "not_ordered").length,
      },
      expiringSoon: items.filter((i) => {
        if (!i.expiresAt) return false;
        const daysLeft = (new Date(i.expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24);
        return daysLeft > 0 && daysLeft <= 30;
      }).length,
    };

    return NextResponse.json({ items, summary });
  } catch (error) {
    console.error("Error fetching checklist:", error);
    return NextResponse.json({ error: "Failed to fetch checklist" }, { status: 500 });
  }
}
