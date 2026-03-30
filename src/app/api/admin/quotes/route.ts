import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/db/admin-auth";
import { db } from "@/lib/db";
import { quotes, activityLogs, deals } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";

// GET /api/admin/quotes?dealId=X — list quotes for a deal
export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const dealId = searchParams.get("dealId");

  if (!dealId) {
    return NextResponse.json(
      { error: "dealId is required" },
      { status: 400 }
    );
  }

  const allQuotes = await db
    .select()
    .from(quotes)
    .where(eq(quotes.dealId, dealId))
    .orderBy(desc(quotes.createdAt));

  return NextResponse.json({ quotes: allQuotes });
}

// POST /api/admin/quotes — create a new quote
export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const {
    dealId,
    loanType,
    loanAmount,
    rate,
    points,
    term,
    structure,
    prepayPenalty,
    lenderFee,
    originationCost,
    monthlyPayment,
    estimatedCashToClose,
    pricingSnapshot,
    notes,
  } = body;

  if (!dealId || !loanType || !loanAmount || !rate || !points) {
    return NextResponse.json(
      { error: "dealId, loanType, loanAmount, rate, and points are required" },
      { status: 400 }
    );
  }

  // Verify deal exists
  const [deal] = await db.select().from(deals).where(eq(deals.id, dealId));
  if (!deal) {
    return NextResponse.json({ error: "Deal not found" }, { status: 404 });
  }

  const [quote] = await db
    .insert(quotes)
    .values({
      dealId,
      loanType,
      loanAmount: Math.round(Number(loanAmount)),
      rate: String(rate),
      points: String(points),
      term: term ? Number(term) : undefined,
      structure: structure || undefined,
      prepayPenalty: prepayPenalty || undefined,
      lenderFee: lenderFee ? Math.round(Number(lenderFee)) : undefined,
      originationCost: originationCost
        ? Math.round(Number(originationCost))
        : undefined,
      monthlyPayment: monthlyPayment
        ? Math.round(Number(monthlyPayment))
        : undefined,
      estimatedCashToClose: estimatedCashToClose
        ? Math.round(Number(estimatedCashToClose))
        : undefined,
      pricingSnapshot: pricingSnapshot || undefined,
      notes: notes || undefined,
      createdBy: user.email,
    })
    .returning();

  // Log activity
  const appId =
    deal.fullAppId || deal.prequalId || deal.quickAppId || deal.id;
  await db.insert(activityLogs).values({
    applicationId: appId,
    activityType: "quote_created",
    description: `Quote created: ${rate}% / ${points} pts on $${Number(loanAmount).toLocaleString()}`,
    newValue: { quoteId: quote.id, rate, points, loanAmount },
    performedBy: user.email,
    performedByName:
      [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email,
  });

  return NextResponse.json({ quote }, { status: 201 });
}

// PATCH /api/admin/quotes — update a quote
export async function PATCH(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { id, ...updates } = body;

  if (!id) {
    return NextResponse.json(
      { error: "Quote id is required" },
      { status: 400 }
    );
  }

  const [existing] = await db
    .select()
    .from(quotes)
    .where(eq(quotes.id, id));
  if (!existing) {
    return NextResponse.json({ error: "Quote not found" }, { status: 404 });
  }

  const updateData: Record<string, unknown> = { updatedAt: new Date() };

  if (updates.rate !== undefined) updateData.rate = String(updates.rate);
  if (updates.points !== undefined)
    updateData.points = String(updates.points);
  if (updates.loanAmount !== undefined)
    updateData.loanAmount = Math.round(Number(updates.loanAmount));
  if (updates.term !== undefined) updateData.term = Number(updates.term);
  if (updates.structure !== undefined) updateData.structure = updates.structure;
  if (updates.prepayPenalty !== undefined)
    updateData.prepayPenalty = updates.prepayPenalty;
  if (updates.lenderFee !== undefined)
    updateData.lenderFee = Math.round(Number(updates.lenderFee));
  if (updates.originationCost !== undefined)
    updateData.originationCost = Math.round(Number(updates.originationCost));
  if (updates.monthlyPayment !== undefined)
    updateData.monthlyPayment = Math.round(Number(updates.monthlyPayment));
  if (updates.estimatedCashToClose !== undefined)
    updateData.estimatedCashToClose = Math.round(
      Number(updates.estimatedCashToClose)
    );
  if (updates.notes !== undefined) updateData.notes = updates.notes;
  if (updates.pricingSnapshot !== undefined)
    updateData.pricingSnapshot = updates.pricingSnapshot;

  // Status transitions
  if (updates.status !== undefined) {
    updateData.status = updates.status;
    if (updates.status === "sent") {
      updateData.sentAt = new Date();
      // Default expiry: 30 days from now
      if (!updates.expiresAt) {
        const expires = new Date();
        expires.setDate(expires.getDate() + 30);
        updateData.expiresAt = expires;
      }
    }
    if (updates.status === "accepted") {
      updateData.acceptedAt = new Date();
    }
  }
  if (updates.expiresAt !== undefined)
    updateData.expiresAt = new Date(updates.expiresAt);

  const [updated] = await db
    .update(quotes)
    .set(updateData)
    .where(eq(quotes.id, id))
    .returning();

  // Log status changes
  if (updates.status && updates.status !== existing.status) {
    const [deal] = await db
      .select()
      .from(deals)
      .where(eq(deals.id, existing.dealId));
    const appId =
      deal?.fullAppId || deal?.prequalId || deal?.quickAppId || existing.dealId;

    const activityTypeMap: Record<string, string> = {
      sent: "quote_sent",
      accepted: "quote_accepted",
      withdrawn: "quote_withdrawn",
    };
    const activityType =
      activityTypeMap[updates.status] || "quote_updated";

    await db.insert(activityLogs).values({
      applicationId: appId,
      activityType,
      description: `Quote ${existing.id} status changed to ${updates.status}`,
      previousValue: { status: existing.status },
      newValue: { status: updates.status },
      performedBy: user.email,
      performedByName:
        [user.firstName, user.lastName].filter(Boolean).join(" ") ||
        user.email,
    });
  }

  return NextResponse.json({ quote: updated });
}
