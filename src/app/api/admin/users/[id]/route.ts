import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { adminUsers } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { getAuthUser } from "@/lib/db/admin-auth";

// PATCH /api/admin/users/[id] — update a user
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const currentUser = await getAuthUser(request, ["superadmin"]);
  if (!currentUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = await request.json();
  const updates: Record<string, any> = { updatedAt: new Date() };

  if (body.firstName !== undefined) updates.firstName = body.firstName;
  if (body.lastName !== undefined) updates.lastName = body.lastName;

  if (body.role !== undefined) {
    const validRoles = ["superadmin", "admin", "underwriter", "processor", "viewer"];
    if (!validRoles.includes(body.role)) {
      return NextResponse.json(
        { success: false, message: "Invalid role" },
        { status: 400 }
      );
    }
    // Prevent demoting yourself
    if (id === currentUser.id && body.role !== "superadmin") {
      return NextResponse.json(
        { success: false, message: "You cannot change your own role" },
        { status: 400 }
      );
    }
    updates.role = body.role;
  }

  if (body.isActive !== undefined) {
    // Prevent deactivating yourself
    if (id === currentUser.id) {
      return NextResponse.json(
        { success: false, message: "You cannot deactivate your own account" },
        { status: 400 }
      );
    }
    updates.isActive = body.isActive ? "true" : "false";
  }

  if (body.password) {
    if (body.password.length < 8) {
      return NextResponse.json(
        { success: false, message: "Password must be at least 8 characters" },
        { status: 400 }
      );
    }
    updates.passwordHash = await bcrypt.hash(body.password, 12);
  }

  await db.update(adminUsers).set(updates).where(eq(adminUsers.id, id));

  return NextResponse.json({ success: true });
}

// DELETE /api/admin/users/[id] — deactivate a user (soft delete)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const currentUser = await getAuthUser(request, ["superadmin"]);
  if (!currentUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  if (id === currentUser.id) {
    return NextResponse.json(
      { success: false, message: "You cannot deactivate your own account" },
      { status: 400 }
    );
  }

  await db
    .update(adminUsers)
    .set({ isActive: "false", updatedAt: new Date() })
    .where(eq(adminUsers.id, id));

  return NextResponse.json({ success: true });
}
