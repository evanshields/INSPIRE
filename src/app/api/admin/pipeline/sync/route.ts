import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/db/admin-auth";
import { db } from "@/lib/db";
import {
  deals,
  quickApplications,
  preapprovalApplications,
  fullApplications,
} from "@/lib/db/schema";
import { eq, isNull, sql } from "drizzle-orm";

// POST /api/admin/pipeline/sync — backfill deals for existing applications
export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let created = 0;
  let linked = 0;

  // 1. Find quick apps that don't have a deal yet
  const quickApps = await db.select().from(quickApplications);
  const existingDeals = await db.select().from(deals);

  // Build lookup sets
  const dealsWithQuickApp = new Set(
    existingDeals.filter((d) => d.quickAppId).map((d) => d.quickAppId)
  );
  const dealsWithPrequal = new Set(
    existingDeals.filter((d) => d.prequalId).map((d) => d.prequalId)
  );
  const dealsWithFullApp = new Set(
    existingDeals.filter((d) => d.fullAppId).map((d) => d.fullAppId)
  );

  // Map prequal ID → deal for linking
  const prequalToDeal = new Map<string, string>();
  const quickAppToDeal = new Map<string, string>();
  for (const d of existingDeals) {
    if (d.prequalId) prequalToDeal.set(d.prequalId, d.id);
    if (d.quickAppId) quickAppToDeal.set(d.quickAppId, d.id);
  }

  // 2. Process quick apps — each unlinked quick app becomes a deal
  for (const qa of quickApps) {
    if (dealsWithQuickApp.has(qa.id)) continue;

    // Check if this quick app has a linked prequal that already has a deal
    if (qa.linkedPrequalId && dealsWithPrequal.has(qa.linkedPrequalId)) {
      // Link this quick app to the existing deal
      const dealId = prequalToDeal.get(qa.linkedPrequalId);
      if (dealId) {
        await db
          .update(deals)
          .set({ quickAppId: qa.id, updatedAt: new Date() })
          .where(eq(deals.id, dealId));
        linked++;
        quickAppToDeal.set(qa.id, dealId);
        dealsWithQuickApp.add(qa.id);
      }
      continue;
    }

    // Determine initial stage based on app status and linked apps
    let stage = "prospect";
    if (qa.linkedFullAppId) {
      stage = "application";
    } else if (qa.linkedPrequalId) {
      stage = "prospect"; // has prequal but no full app yet
    }

    const loanTypeLabels: Record<string, string> = {
      fix_and_flip: "Fix & Flip",
      bridge: "Bridge Loan",
      ground_up: "Ground-Up Construction",
      dscr_rental: "DSCR Rental",
    };

    const [newDeal] = await db
      .insert(deals)
      .values({
        quickAppId: qa.id,
        pipelineStage: stage,
        stageEnteredAt: qa.createdAt,
        stageHistory: [{ stage, enteredAt: qa.createdAt.toISOString() }],
        borrowerName: qa.fullName,
        borrowerEmail: qa.email,
        loanType: loanTypeLabels[qa.loanType] || qa.loanType,
        loanAmount: qa.financingNeeded,
        propertyAddress: qa.propertyAddress || undefined,
        propertyState: qa.propertyState,
        createdAt: qa.createdAt,
      })
      .returning();

    quickAppToDeal.set(qa.id, newDeal.id);
    dealsWithQuickApp.add(qa.id);
    created++;
  }

  // 3. Process pre-quals that aren't linked to any deal yet
  const prequalApps = await db.select().from(preapprovalApplications);
  // Refresh deals after quick app processing
  const refreshedDeals = await db.select().from(deals);
  const refreshedPrequalSet = new Set(
    refreshedDeals.filter((d) => d.prequalId).map((d) => d.prequalId)
  );

  for (const pq of prequalApps) {
    if (refreshedPrequalSet.has(pq.id)) continue;

    // Check if there's a quick app deal we can link to
    // Look for quick apps that reference this prequal
    const linkingQuickApp = quickApps.find((qa) => qa.linkedPrequalId === pq.id);
    if (linkingQuickApp && quickAppToDeal.has(linkingQuickApp.id)) {
      const dealId = quickAppToDeal.get(linkingQuickApp.id)!;
      const loanDetails = pq.loanDetails as Record<string, string> | null;
      await db
        .update(deals)
        .set({
          prequalId: pq.id,
          loanAmount: loanDetails?.financingNeeded || undefined,
          assignedTo: pq.assignedTo || undefined,
          updatedAt: new Date(),
        })
        .where(eq(deals.id, dealId));
      linked++;
      continue;
    }

    // Standalone prequal — create a new deal
    const name = [pq.firstName, pq.lastName].filter(Boolean).join(" ") || "Unknown";
    const loanDetails = pq.loanDetails as Record<string, string> | null;
    const propertyInfo = pq.propertyInfo as Record<string, string> | null;

    await db.insert(deals).values({
      prequalId: pq.id,
      pipelineStage: "prospect",
      stageEnteredAt: pq.createdAt,
      stageHistory: [{ stage: "prospect", enteredAt: pq.createdAt.toISOString() }],
      borrowerName: name,
      borrowerEmail: pq.email || undefined,
      loanType: loanDetails?.loanType || undefined,
      loanAmount: loanDetails?.financingNeeded || undefined,
      propertyAddress: propertyInfo?.address || undefined,
      propertyState: propertyInfo?.state || undefined,
      assignedTo: pq.assignedTo || undefined,
      createdAt: pq.createdAt,
    });
    created++;
  }

  // 4. Process full apps that aren't linked to any deal yet
  const fullApps = await db.select().from(fullApplications);
  const refreshedDeals2 = await db.select().from(deals);
  const refreshedFullAppSet = new Set(
    refreshedDeals2.filter((d) => d.fullAppId).map((d) => d.fullAppId)
  );
  const prequalToDeal2 = new Map<string, string>();
  for (const d of refreshedDeals2) {
    if (d.prequalId) prequalToDeal2.set(d.prequalId, d.id);
  }

  for (const fa of fullApps) {
    if (refreshedFullAppSet.has(fa.id)) continue;

    // Try to link to existing deal via prequal or quick app
    if (fa.linkedPrequalId && prequalToDeal2.has(fa.linkedPrequalId)) {
      const dealId = prequalToDeal2.get(fa.linkedPrequalId)!;
      await db
        .update(deals)
        .set({
          fullAppId: fa.id,
          pipelineStage: "application",
          stageEnteredAt: fa.createdAt,
          assignedTo: fa.assignedTo || undefined,
          updatedAt: new Date(),
        })
        .where(eq(deals.id, dealId));
      linked++;
      continue;
    }

    // Standalone full app
    const entityInfo = fa.entityInfo as Record<string, string> | null;
    const guarantor = fa.primaryGuarantor as Record<string, string> | null;
    const properties = fa.properties as Array<Record<string, string>> | null;
    const firstProp = properties?.[0];

    const loanTypeLabels: Record<string, string> = {
      fix_and_flip: "Fix & Flip",
      bridge: "Bridge Loan",
      ground_up: "Ground-Up Construction",
      dscr_rental: "DSCR Rental",
    };

    await db.insert(deals).values({
      fullAppId: fa.id,
      pipelineStage: fa.status === "submitted" ? "application" : "prospect",
      stageEnteredAt: fa.createdAt,
      stageHistory: [
        {
          stage: fa.status === "submitted" ? "application" : "prospect",
          enteredAt: fa.createdAt.toISOString(),
        },
      ],
      borrowerName: guarantor?.fullName || entityInfo?.entityName || "Unknown",
      borrowerEmail: guarantor?.email || undefined,
      loanType: loanTypeLabels[fa.loanType || ""] || fa.loanType || undefined,
      loanAmount: firstProp?.financingNeeded || undefined,
      propertyAddress: firstProp?.address || undefined,
      propertyState: firstProp?.state || undefined,
      assignedTo: fa.assignedTo || undefined,
      createdAt: fa.createdAt,
    });
    created++;
  }

  return NextResponse.json({
    success: true,
    created,
    linked,
    message: `Created ${created} new deals, linked ${linked} existing applications`,
  });
}
