import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { adminUsers, adminSessions } from "@/lib/db/schema";
import { eq, and, gt } from "drizzle-orm";

export async function getAuthUser(
  request: NextRequest,
  allowedRoles?: string[]
) {
  const token = request.cookies.get("admin_session")?.value;
  if (!token) return null;

  const [session] = await db
    .select()
    .from(adminSessions)
    .where(
      and(eq(adminSessions.id, token), gt(adminSessions.expiresAt, new Date()))
    );

  if (!session) return null;

  const [user] = await db
    .select()
    .from(adminUsers)
    .where(
      and(eq(adminUsers.id, session.userId), eq(adminUsers.isActive, "true"))
    );

  if (!user) return null;

  // Optional role check
  if (allowedRoles && !allowedRoles.includes(user.role ?? "")) {
    return null;
  }

  return user;
}
