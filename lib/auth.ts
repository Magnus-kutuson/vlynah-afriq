import "server-only";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { isStale, readSession } from "@/lib/session";

export type Admin = { id: string; email: string; name: string };

/** The signed-in admin, or null. Re-checked against the database on every call. */
export async function getAdmin(): Promise<Admin | null> {
  const session = await readSession("admin");
  if (!session) return null;
  const admin = await db.adminUser.findUnique({
    where: { id: session.userId },
    select: { id: true, email: true, name: true, passwordChangedAt: true },
  });
  // A password change signs out every session created before it.
  if (!admin || isStale(session, admin.passwordChangedAt)) return null;
  return { id: admin.id, email: admin.email, name: admin.name };
}

/**
 * Use at the top of every admin page and every admin action.
 * Sends anyone who isn't signed in to the login page.
 */
export async function requireAdmin(): Promise<Admin> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}
