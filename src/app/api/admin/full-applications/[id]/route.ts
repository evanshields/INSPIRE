import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/db/admin-auth";
import { db } from "@/lib/db";
import { fullApplications } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { logActivity, diffFields, describeChanges } from "@/lib/db/audit";
import { encrypt, decrypt, maskSSN, maskEIN } from "@/lib/encryption";

const EDITABLE_FIELDS = [
  "status", "loanType", "entityInfo", "ownershipStructure",
  "primaryGuarantor", "additionalGuarantors", "backgroundAnswers",
  "financialStatement", "experience", "sreoOwned", "sreoSold",
  "properties", "scopeOfWork", "thirdPartyContacts", "documents",
  "certificationSigned", "creditAuthSigned", "signatureName",
  "adminNotes", "assignedTo",
];

function maskApp(app: any): any {
  const masked = { ...app };
  const g = masked.primaryGuarantor as any;
  if (g?.ssn) {
    try {
      const decrypted = decrypt(g.ssn);
      masked.primaryGuarantor = { ...g, ssn: maskSSN(decrypted) };
    } catch {
      masked.primaryGuarantor = { ...g, ssn: "••••••" + g.ssn.slice(-4) };
    }
  }
  const e = masked.entityInfo as any;
  if (e?.ein) {
    try {
      const decrypted = decrypt(e.ein);
      masked.entityInfo = { ...e, ein: maskEIN(decrypted) };
    } catch {
      masked.entityInfo = { ...e, ein: "••••" + e.ein.slice(-4) };
    }
  }
  return masked;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const [app] = await db
    .select()
    .from(fullApplications)
    .where(eq(fullApplications.id, id));

  if (!app) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true, application: maskApp(app) });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = await request.json();

  const [current] = await db
    .select()
    .from(fullApplications)
    .where(eq(fullApplications.id, id));

  if (!current) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Build update data
  const updateData: Record<string, any> = { updatedAt: new Date() };
  for (const field of EDITABLE_FIELDS) {
    if (body[field] !== undefined) {
      updateData[field] = body[field];
    }
  }

  // Handle SSN encryption — skip if value contains mask pattern
  if (updateData.primaryGuarantor) {
    const g = updateData.primaryGuarantor;
    if (g.ssn && (g.ssn.includes("***") || g.ssn.includes("••"))) {
      // Admin didn't change SSN, preserve existing
      const existing = current.primaryGuarantor as any;
      g.ssn = existing?.ssn || null;
    } else if (g.ssn && g.ssn.length >= 4) {
      g.ssn = encrypt(g.ssn.replace(/\D/g, ""));
    }
  }

  // Handle EIN encryption
  if (updateData.entityInfo) {
    const e = updateData.entityInfo;
    if (e.ein && (e.ein.includes("***") || e.ein.includes("••"))) {
      const existing = current.entityInfo as any;
      e.ein = existing?.ein || null;
    } else if (e.ein && e.ein.length >= 4) {
      e.ein = encrypt(e.ein.replace(/\D/g, ""));
    }
  }

  // Compute diff for audit (compare against masked current for display)
  const maskedCurrent = maskApp(current);
  const diff = diffFields(maskedCurrent as any, body, EDITABLE_FIELDS);
  if (diff.changed) {
    await logActivity({
      applicationId: id,
      activityType: "section_updated",
      description: describeChanges(diff.changedFields),
      previousValue: diff.previousValue,
      newValue: diff.newValue,
      performedBy: user.email,
      performedByName: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email,
    });
  }

  await db
    .update(fullApplications)
    .set(updateData)
    .where(eq(fullApplications.id, id));

  // Return the updated, masked application
  const [updated] = await db
    .select()
    .from(fullApplications)
    .where(eq(fullApplications.id, id));

  return NextResponse.json({ success: true, application: maskApp(updated) });
}
