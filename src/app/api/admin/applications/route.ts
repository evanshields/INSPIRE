import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/db/admin-auth";
import { db } from "@/lib/db";
import { preapprovalApplications } from "@/lib/db/schema";
import { desc } from "drizzle-orm";

// GET /api/admin/applications — list all preapproval applications
export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const applications = await db
    .select()
    .from(preapprovalApplications)
    .orderBy(desc(preapprovalApplications.createdAt));

  return NextResponse.json({
    success: true,
    applications,
    total: applications.length,
  });
}
