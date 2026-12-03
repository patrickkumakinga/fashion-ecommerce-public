import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { db } from "@/db";
import { products, productImages } from "@/db/schema";
import { requireAdmin } from "@/lib/permissions";
import { desc, eq } from "drizzle-orm";
import AdminSidebar from "@/components/admin/sidebar";
import { toggleProductStatus } from "./actions";

async function ProductsContent() {
  await connection();

  const user = await requireAdmin();

  const productList = await db
    .select()
    .from(products)
    .orderBy(desc(products.createdAt));

  const imageList = await db
    .select()
    .from(productImages)
    .where(eq(productImages.isPrimary, true));

  const productsWithImages = productList.map((product) => ({
    ...product,
    image: imageList.find(
      (image) => image.productId === product.id
    ),
  }));

  return (
    <div className="flex min-h-screen bg-[#f5f3ef]">
      <AdminSidebar role={user.role} />

      <main className="min-w-0 flex-1 p-4 sm:p-8">
        <div className="mx-auto max-w-7xl">
          <p className="text-sm text-gray-500">
            Fashion Store / Administration / Produits
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold">
                Gestion des produits
              </h1>

              <p className="mt-2 text-gray-500">
                Nombre de produits : {productList.length}
              </p>
            </div>

            <Link
              href="/admin/products/new"
              className="rounded-lg bg-black px-5 py-3 text-sm font-medium text-white hover:bg-gray-800"
            >
              Ajouter un produit
            </Link>
          </div>

          <div className="mt-8 space-y-3">
            {productsWithImages.length === 0 ? (
              <div className="rounded-xl border bg-white p-8 text-center text-gray-500">
                Aucun produit enregistré pour le moment.
              </div>
            ) : (
              productsWithImages.map((product) => (
                <div
                  key={product.id}
                  className="flex flex-col gap-4 rounded-xl border bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-4">
                    {product.image ? (
                      <img
                        src={product.image.imageUrl}
                        alt={product.image.altText || product.name}
                        className="h-20 w-20 shrink-0 rounded-lg border object-cover"
                      />
                    ) : (
                      <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-xs text-gray-500">
                        Sans image
                      </div>
                    )}

                    <div className="min-w-0">
                      <h2 className="break-words font-semibold">
                        {product.name}
                      </h2>

                      <p className="mt-1 text-sm text-gray-500">
                        Prix : {product.price} {product.currency}
                      </p>

                      <p className="mt-1 text-sm">
                        Statut : {product.isActive ? "Actif" : "Inactif"}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-4 sm:justify-end">
                    <Link
                      href={`/admin/products/${product.id}/edit`}
                      className="font-medium underline hover:text-gray-600"
                    >
                      Modifier
                    </Link>

                    <form action={toggleProductStatus}>
                      <input
                        type="hidden"
                        name="productId"
                        value={product.id}
                      />

                      <button
                        type="submit"
                        className="text-sm font-medium underline hover:text-gray-600"
                      >
                        {product.isActive ? "Désactiver" : "Activer"}
                      </button>
                    </form>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<p className="p-8">Chargement des produits...</p>}>
      <ProductsContent />
    </Suspense>
  );
}
