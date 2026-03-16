import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getAuthUser } from "@/lib/db/admin-auth";
import { db } from "@/lib/db";
import { uploadTokens } from "@/lib/db/schema";
import { eq, and, desc } from "drizzle-orm";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const dealId = request.nextUrl.searchParams.get("dealId");
  if (!dealId) {
    return NextResponse.json(
      { error: "dealId is required" },
      { status: 400 }
    );
  }

  try {
    const rows = await db
      .select()
      .from(uploadTokens)
      .where(
        and(eq(uploadTokens.dealId, dealId), eq(uploadTokens.isActive, true))
      )
      .orderBy(desc(uploadTokens.createdAt));

    return NextResponse.json({ success: true, tokens: rows });
  } catch (error) {
    console.error("Error listing upload tokens:", error);
    return NextResponse.json(
      { error: "Failed to list upload tokens" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const {
      dealId,
      dealType,
      label,
      expiresInDays = 30,
      maxUploads = 50,
    } = body;

    if (!dealId || !dealType) {
      return NextResponse.json(
        { error: "dealId and dealType are required" },
        { status: 400 }
      );
    }

    const generatedToken = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(
      Date.now() + expiresInDays * 24 * 60 * 60 * 1000
    );

    const [row] = await db
      .insert(uploadTokens)
      .values({
        dealId,
        dealType,
        token: generatedToken,
        label: label || null,
        expiresAt,
        maxUploads,
        createdBy: user.email,
      })
      .returning();

    return NextResponse.json({
      success: true,
      token: row,
      uploadUrl: "https://upload.usdvcapital.com/" + generatedToken,
    });
  } catch (error) {
    console.error("Error creating upload token:", error);
    return NextResponse.json(
      { error: "Failed to create upload token" },
      { status: 500 }
    );
  }
}
