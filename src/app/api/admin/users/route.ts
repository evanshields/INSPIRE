import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { adminUsers } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { getAuthUser } from "@/lib/db/admin-auth";
import { sendTeamInvitation } from "@/lib/email";

// GET /api/admin/users — list all admin users
export async function GET(request: NextRequest) {
  const user = await getAuthUser(request, ["superadmin"]);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const users = await db
    .select({
      id: adminUsers.id,
      email: adminUsers.email,
      firstName: adminUsers.firstName,
      lastName: adminUsers.lastName,
      role: adminUsers.role,
      isActive: adminUsers.isActive,
      lastLoginAt: adminUsers.lastLoginAt,
      createdAt: adminUsers.createdAt,
    })
    .from(adminUsers);

  return NextResponse.json({ users });
}

// POST /api/admin/users — create a new admin user
export async function POST(request: NextRequest) {
  const currentUser = await getAuthUser(request, ["superadmin"]);
  if (!currentUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { email, firstName, lastName, role, password } = await request.json();

  if (!email || !password) {
    return NextResponse.json(
      { success: false, message: "Email and password are required" },
      { status: 400 }
    );
  }

  if (password.length < 8) {
    return NextResponse.json(
      { success: false, message: "Password must be at least 8 characters" },
      { status: 400 }
    );
  }

  const validRoles = ["superadmin", "admin", "underwriter", "processor", "viewer"];
  if (role && !validRoles.includes(role)) {
    return NextResponse.json(
      { success: false, message: `Invalid role. Must be one of: ${validRoles.join(", ")}` },
      { status: 400 }
    );
  }

  const hash = await bcrypt.hash(password, 12);

  // Check for existing user (may be deactivated)
  const [existing] = await db
    .select({ id: adminUsers.id, isActive: adminUsers.isActive })
    .from(adminUsers)
    .where(eq(adminUsers.email, email.toLowerCase()));

  let newUser;

  if (existing && existing.isActive === "true") {
    return NextResponse.json(
      { success: false, message: "A user with this email already exists" },
      { status: 409 }
    );
  } else if (existing) {
    // Reactivate deactivated user with new details
    [newUser] = await db
      .update(adminUsers)
      .set({
        passwordHash: hash,
        firstName: firstName || null,
        lastName: lastName || null,
        role: role || "admin",
        isActive: "true",
        updatedAt: new Date(),
      })
      .where(eq(adminUsers.id, existing.id))
      .returning({
        id: adminUsers.id,
        email: adminUsers.email,
        firstName: adminUsers.firstName,
        lastName: adminUsers.lastName,
        role: adminUsers.role,
      });
  } else {
    [newUser] = await db
      .insert(adminUsers)
      .values({
        email: email.toLowerCase(),
        passwordHash: hash,
        firstName: firstName || null,
        lastName: lastName || null,
        role: role || "admin",
        isActive: "true",
      })
      .returning({
        id: adminUsers.id,
        email: adminUsers.email,
        firstName: adminUsers.firstName,
        lastName: adminUsers.lastName,
        role: adminUsers.role,
      });
  }

  // Send invitation email (non-blocking)
  sendTeamInvitation({
    email: email.toLowerCase(),
    firstName: firstName || null,
    role: role || "admin",
    password,
    invitedBy: [currentUser.firstName, currentUser.lastName].filter(Boolean).join(" ") || currentUser.email,
  }).catch((err) => console.error("Failed to send invite:", err));

  return NextResponse.json({ success: true, user: newUser });
}
