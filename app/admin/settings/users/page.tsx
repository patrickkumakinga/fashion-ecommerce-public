import { Suspense } from "react";
import { connection } from "next/server";
import { eq, asc } from "drizzle-orm";

import { db } from "@/db";
import { users } from "@/db/schema";
import { requireOwner } from "@/lib/permissions";
import AdminSidebar from "@/components/admin/sidebar";
import UsersForm from "./users-form";

async function UsersContent() {
  await connection();
  const user = await requireOwner();

  const admins = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      isActive: users.isActive,
    })
    .from(users)
    .where(eq(users.role, "ADMIN"))
    .orderBy(asc(users.id));

  return (
    <div className="flex min-h-screen bg-[#f5f3ef]">
      <AdminSidebar role={user.role} />
      <main className="min-w-0 flex-1 p-4 sm:p-8">
        <div className="mx-auto max-w-7xl">
          <UsersForm admins={admins} />
        </div>
      </main>
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8">
          Chargement des administrateurs...
        </div>
      }
    >
      <UsersContent />
    </Suspense>
  );
}
