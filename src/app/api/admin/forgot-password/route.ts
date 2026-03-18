import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { db } from "@/lib/db";
import { adminUsers } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

const SECRET = process.env.ENCRYPTION_KEY || "fallback-key";

function generateResetToken(userId: string): string {
  const expires = Date.now() + 30 * 60 * 1000; // 30 minutes
  const payload = `${userId}:${expires}`;
  const signature = crypto
    .createHmac("sha256", SECRET)
    .update(payload)
    .digest("hex");
  return Buffer.from(`${payload}:${signature}`).toString("base64url");
}

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();

    // Always return success to prevent email enumeration
    if (!email) {
      return NextResponse.json({ sent: true });
    }

    const [user] = await db
      .select({ id: adminUsers.id, email: adminUsers.email, firstName: adminUsers.firstName })
      .from(adminUsers)
      .where(eq(adminUsers.email, email.toLowerCase().trim()));

    if (user) {
      const token = generateResetToken(user.id);
      const resetUrl = `https://inspire.usdvcapital.com/login?reset=${token}`;

      // Send email via Resend
      const { Resend } = await import("resend");
      const resendKey = process.env.RESEND_API_KEY;
      if (resendKey) {
        const resend = new Resend(resendKey);
        await resend.emails.send({
          from: "Inspire by USDV Capital <inspire@inspire.usdvcapital.com>",
          to: user.email,
          subject: "Reset your Inspire password",
          html: `
            <div style="font-family: system-ui, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px;">
              <h2 style="color: #000;">Reset Your Password</h2>
              <p>Hi ${user.firstName || "there"},</p>
              <p>Click the link below to reset your Inspire password. This link expires in 30 minutes.</p>
              <p style="margin: 24px 0;">
                <a href="${resetUrl}" style="background: #0171E2; color: #fff; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: 600;">Reset Password</a>
              </p>
              <p style="color: #888; font-size: 13px;">If you didn't request this, you can safely ignore this email.</p>
            </div>
          `,
        });
      }
    }

    return NextResponse.json({ sent: true });
  } catch (error) {
    console.error("Forgot password error:", error);
    return NextResponse.json({ sent: true });
  }
}
