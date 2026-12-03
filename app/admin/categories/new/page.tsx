
import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/permissions";
import AdminSidebar from "@/components/admin/sidebar";
import CategoryForm from "../category-form";

async function NewCategoryContent() {
  await connection();

  const user = await requireAdmin();

  return (
    <div className="flex min-h-screen bg-[#f5f3ef]">
      <AdminSidebar role={user.role} />

      <div className="min-w-0 flex-1">
        <CategoryForm />
      </div>
    </div>
  );
}

export default function NewCategoryPage() {
  return (
    <Suspense fallback={<p className="p-8">Chargement...</p>}>
      <NewCategoryContent />
    </Suspense>
  );
}
