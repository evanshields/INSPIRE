import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { adminUsers } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

const SECRET = process.env.ENCRYPTION_KEY || "fallback-key";

function verifyResetToken(token: string): string | null {
  try {
    const decoded = Buffer.from(token, "base64url").toString();
    const [userId, expiresStr, signature] = decoded.split(":");
    if (!userId || !expiresStr || !signature) return null;

    const expires = parseInt(expiresStr, 10);
    if (Date.now() > expires) return null;

    const payload = `${userId}:${expiresStr}`;
    const expected = crypto
      .createHmac("sha256", SECRET)
      .update(payload)
      .digest("hex");

    if (!crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature))) {
      return null;
    }

    return userId;
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  try {
    const { token, password } = await request.json();

    if (!token || !password || password.length < 8) {
      return NextResponse.json(
        { success: false, message: "Invalid token or password too short (min 8 characters)" },
        { status: 400 }
      );
    }

    const userId = verifyResetToken(token);
    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Invalid or expired reset link" },
        { status: 401 }
      );
    }

    const hash = await bcrypt.hash(password, 12);
    await db
      .update(adminUsers)
      .set({ passwordHash: hash, updatedAt: new Date() })
      .where(eq(adminUsers.id, userId));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Reset password error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to reset password" },
      { status: 500 }
    );
  }
}
