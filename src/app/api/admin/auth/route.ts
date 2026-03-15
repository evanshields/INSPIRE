import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { adminUsers, adminSessions } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";

function generateSessionToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

const COOKIE_DOMAIN =
  process.env.NODE_ENV === "production" ? ".usdvcapital.com" : undefined;

// Seed default admin if none exist
async function ensureDefaultAdmin() {
  const [existing] = await db
    .select({ id: adminUsers.id })
    .from(adminUsers)
    .limit(1);

  if (!existing) {
    const hash = await bcrypt.hash("Usdv2026!Inspire", 12);
    await db.insert(adminUsers).values({
      email: "admin@usdvcapital.com",
      passwordHash: hash,
      firstName: "Admin",
      role: "superadmin",
      isActive: "true",
    });
  }
}

// Check if a hash is SHA-256 (64 hex chars) vs bcrypt ($2a$/$2b$ prefix)
function isSha256Hash(hash: string): boolean {
  return /^[a-f0-9]{64}$/.test(hash);
}

// POST /api/admin/auth — login
export async function POST(request: NextRequest) {
  try {
    await ensureDefaultAdmin();
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { success: false, message: "Email and password required" },
        { status: 400 }
      );
    }

    const [user] = await db
      .select()
      .from(adminUsers)
      .where(and(eq(adminUsers.email, email), eq(adminUsers.isActive, "true")));

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Invalid credentials" },
        { status: 401 }
      );
    }

    // Support both legacy SHA-256 and new bcrypt hashes during migration
    let passwordValid = false;
    if (isSha256Hash(user.passwordHash)) {
      // Legacy SHA-256 check
      const sha256Hash = crypto
        .createHash("sha256")
        .update(password)
        .digest("hex");
      passwordValid = user.passwordHash === sha256Hash;

      // Auto-migrate to bcrypt on successful login
      if (passwordValid) {
        const bcryptHash = await bcrypt.hash(password, 12);
        await db
          .update(adminUsers)
          .set({ passwordHash: bcryptHash, updatedAt: new Date() })
          .where(eq(adminUsers.id, user.id));
      }
    } else {
      // Bcrypt check
      passwordValid = await bcrypt.compare(password, user.passwordHash);
    }

    if (!passwordValid) {
      return NextResponse.json(
        { success: false, message: "Invalid credentials" },
        { status: 401 }
      );
    }

    // Update last login
    await db
      .update(adminUsers)
      .set({ lastLoginAt: new Date(), updatedAt: new Date() })
      .where(eq(adminUsers.id, user.id));

    const token = generateSessionToken();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await db.insert(adminSessions).values({
      id: token,
      userId: user.id,
      email: user.email,
      role: user.role,
      firstName: user.firstName,
      lastName: user.lastName,
      expiresAt,
    });

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
      },
    });

    response.cookies.set("admin_session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 24 * 60 * 60,
      path: "/",
      ...(COOKIE_DOMAIN ? { domain: COOKIE_DOMAIN } : {}),
    });

    return response;
  } catch (error) {
    console.error("Admin auth error:", error);
    return NextResponse.json(
      { success: false, message: "Authentication failed" },
      { status: 500 }
    );
  }
}
