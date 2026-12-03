
import { auth } from "@/auth";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";

// Vérifie qu'un utilisateur possède un compte actif
export async function requireAdmin() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/admin/login");
  }

  const userId = Number(session.user.id);

  if (!Number.isSafeInteger(userId) || userId <= 0) {
    redirect("/admin/login");
  }

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user || !user.isActive) {
    redirect("/admin/login");
  }

  if (user.role !== "OWNER" && user.role !== "ADMIN") {
    redirect("/admin/login");
  }

  return user;
}

// Réservé au propriétaire
export async function requireOwner() {
  const user = await requireAdmin();

  if (user.role !== "OWNER") {
    redirect("/admin/dashboard");
  }

  return user;
}
