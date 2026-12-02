import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { isAppRole, type AppRole } from "@/lib/roles";

export async function requireRole(
  allowedRoles: readonly AppRole[],
) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  if (
    !isAppRole(session.user.appRole) ||
    !allowedRoles.includes(session.user.appRole)
  ) {
    redirect("/unauthorized");
  }

  return session;
}