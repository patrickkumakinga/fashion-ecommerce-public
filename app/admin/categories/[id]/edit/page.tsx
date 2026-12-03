
import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { categories } from "@/db/schema";
import { requireAdmin } from "@/lib/permissions";
import AdminSidebar from "@/components/admin/sidebar";
import EditCategoryForm from "../../edit-category-form";

type Props = {
  params: Promise<{
    id: string;
  }>;
};

async function EditCategoryContent({ params }: Props) {
  await connection();

  const user = await requireAdmin();

  const { id } = await params;
  const categoryId = Number(id);

  if (!Number.isSafeInteger(categoryId) || categoryId <= 0) {
    notFound();
  }

  const [category] = await db
    .select({
      id: categories.id,
      name: categories.name,
      description: categories.description,
    })
    .from(categories)
    .where(eq(categories.id, categoryId))
    .limit(1);

  if (!category) {
    notFound();
  }

  return (
    <div className="flex min-h-screen bg-[#f5f3ef]">
      <AdminSidebar role={user.role} />

      <div className="min-w-0 flex-1">
        <EditCategoryForm category={category} />
      </div>
    </div>
  );
}

export default function EditCategoryPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="p-8">Chargement de la catégorie...</p>}>
      <EditCategoryContent params={params} />
    </Suspense>
  );
}
