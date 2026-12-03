
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { desc } from "drizzle-orm";

import { db } from "@/db";
import { categories } from "@/db/schema";
import { requireAdmin } from "@/lib/permissions";
import AdminSidebar from "@/components/admin/sidebar";
import DeleteCategoryButton from "./delete-category-button";

async function CategoriesContent() {
  await connection();

  const user = await requireAdmin();

  const categoryList = await db
    .select()
    .from(categories)
    .orderBy(desc(categories.createdAt));

  return (
    <div className="flex min-h-screen bg-[#f5f3ef]">
      <AdminSidebar role={user.role} />

      <main className="min-w-0 flex-1 p-4 sm:p-8">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm text-gray-500">
                Fashion Store / Administration
              </p>

              <h1 className="mt-3 text-3xl font-semibold">
                Gestion des catégories
              </h1>

              <p className="mt-2 text-gray-500">
                Organisez les produits de votre boutique.
              </p>
            </div>

            <Link
              href="/admin/categories/new"
              className="rounded-lg bg-black px-5 py-3 text-sm font-semibold text-white hover:bg-gray-800"
            >
              + Ajouter une catégorie
            </Link>
          </div>

          <div className="mt-8 rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">
              Total des catégories
            </p>

            <p className="mt-2 text-3xl font-bold">
              {categoryList.length}
            </p>
          </div>

          <section className="mt-8 overflow-hidden rounded-xl border bg-white shadow-sm">
            <div className="border-b p-5">
              <h2 className="text-lg font-semibold">
                Liste des catégories
              </h2>
            </div>

            {categoryList.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-gray-500">
                  Aucune catégorie enregistrée.
                </p>

                <Link
                  href="/admin/categories/new"
                  className="mt-4 inline-block font-semibold text-rose-600 hover:underline"
                >
                  Créer votre première catégorie
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[650px] text-left text-sm">
                  <thead className="bg-gray-50 text-gray-500">
                    <tr>
                      <th className="px-5 py-4 font-medium">Nom</th>
                      <th className="px-5 py-4 font-medium">Slug</th>
                      <th className="px-5 py-4 font-medium">Description</th>
                      <th className="px-5 py-4 font-medium">Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {categoryList.map((category) => (
                      <tr
                        key={category.id}
                        className="border-t hover:bg-gray-50"
                      >
                        <td className="px-5 py-4 font-semibold">
                          {category.name}
                        </td>

                        <td className="px-5 py-4 text-gray-500">
                          {category.slug}
                        </td>

                        <td className="max-w-xs px-5 py-4 text-gray-500">
                          {category.description || "—"}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-4">
                            <Link
                              href={`/admin/categories/${category.id}/edit`}
                              className="font-semibold text-blue-600 hover:underline"
                            >
                              Modifier
                            </Link>

                            <DeleteCategoryButton
                            categoryId={category.id}
                            categoryName={category.name}
                            />

                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

export default function CategoriesPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8">
          Chargement des catégories...
        </div>
      }
    >
      <CategoriesContent />
    </Suspense>
  );
}
