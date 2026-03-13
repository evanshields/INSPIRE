import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/db/admin-auth";
import { db } from "@/lib/db";
import { quickApplications } from "@/lib/db/schema";
import { desc } from "drizzle-orm";

// GET /api/admin/quick-applications
export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const applications = await db
    .select()
    .from(quickApplications)
    .orderBy(desc(quickApplications.createdAt));

  return NextResponse.json({ success: true, applications });
}
