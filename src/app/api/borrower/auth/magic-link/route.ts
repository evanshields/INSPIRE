import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { db } from "@/lib/db";
import { borrowerSessions, quickApplications, preapprovalApplications, fullApplications } from "@/lib/db/schema";
import { eq, sql } from "drizzle-orm";
import { sendBorrowerMagicLink } from "@/lib/email";

// POST /api/borrower/auth/magic-link — send a magic link to the borrower's email
export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();

    if (!email || typeof email !== "string") {
      return NextResponse.json(
        { success: false, message: "Email is required" },
        { status: 400 }
      );
    }

    const emailLower = email.toLowerCase().trim();

    // Check if this email has any applications (don't reveal if no apps exist — just say "sent")
    const [hasQuickApp] = await db
      .select({ id: quickApplications.id })
      .from(quickApplications)
      .where(eq(sql`LOWER(${quickApplications.email})`, emailLower))
      .limit(1);

    const [hasPreapproval] = await db
      .select({ id: preapprovalApplications.id })
      .from(preapprovalApplications)
      .where(eq(sql`LOWER(${preapprovalApplications.email})`, emailLower))
      .limit(1);

    const [hasFullApp] = await db
      .select({ id: fullApplications.id })
      .from(fullApplications)
      .where(eq(sql`LOWER(${fullApplications.primaryGuarantor}->>'email')`, emailLower))
      .limit(1);

    const hasApplications = hasQuickApp || hasPreapproval || hasFullApp;

    if (hasApplications) {
      // Generate a secure token
      const token = crypto.randomBytes(32).toString("hex");
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

      // Store the token
      await db.insert(borrowerSessions).values({
        email: emailLower,
        token,
        expiresAt,
      });

      // Send the magic link email
      const baseUrl = process.env.NODE_ENV === "production"
        ? "https://borrow.usdvcapital.com"
        : "http://localhost:3001";

      await sendBorrowerMagicLink({
        email: emailLower,
        token,
        baseUrl,
      });
    }

    // Always return success to prevent email enumeration
    return NextResponse.json({
      success: true,
      message: "If an application exists for this email, a sign-in link has been sent.",
    });
  } catch (error) {
    console.error("Magic link error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to send sign-in link" },
      { status: 500 }
    );
  }
}
