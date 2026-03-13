import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";

// In-memory admin users — will be replaced with database
const adminUsers = new Map<string, {
  id: string;
  email: string;
  passwordHash: string;
  firstName: string | null;
  lastName: string | null;
  role: string;
  isActive: string;
  lastLoginAt: string | null;
  createdAt: string;
}>();

// In-memory sessions
const adminSessions = new Map<string, { userId: string; expiresAt: number }>();

export { adminUsers, adminSessions };

// Seed a default admin user if none exist
function ensureDefaultAdmin() {
  if (adminUsers.size === 0) {
    const id = crypto.randomUUID();
    adminUsers.set(id, {
      id,
      email: "admin@usdvcapital.com",
      passwordHash: hashPassword("admin123"),
      firstName: "Admin",
      lastName: null,
      role: "superadmin",
      isActive: "true",
      lastLoginAt: null,
      createdAt: new Date().toISOString(),
    });
  }
}

function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password).digest("hex");
}

function generateSessionToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

// POST /api/admin/auth — login
export async function POST(request: NextRequest) {
  try {
    ensureDefaultAdmin();
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { success: false, message: "Email and password required" },
        { status: 400 }
      );
    }

    const user = Array.from(adminUsers.values()).find(
      (u) => u.email === email && u.isActive === "true"
    );

    if (!user || user.passwordHash !== hashPassword(password)) {
      return NextResponse.json(
        { success: false, message: "Invalid credentials" },
        { status: 401 }
      );
    }

    // Update last login
    user.lastLoginAt = new Date().toISOString();

    const token = generateSessionToken();
    adminSessions.set(token, {
      userId: user.id,
      expiresAt: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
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
