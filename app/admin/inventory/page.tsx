
import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { desc } from "drizzle-orm";

import { db } from "@/db";
import { products, productVariants } from "@/db/schema";
import { requireAdmin } from "@/lib/permissions";
import AdminSidebar from "@/components/admin/sidebar";
import StockOperationForm from "./stock-operation-form";
import InventoryProductList from "./inventory-product-list";

const LOW_STOCK_LIMIT = 3;

type InventoryPageProps = {
  searchParams: Promise<{ feedback?: string }>;
};

const feedbackMessages: Record<string, string> = {
  stock_updated: "Le stock a été mis à jour et le mouvement a été enregistré.",
  invalid_operation: "L'opération sélectionnée est invalide.",
  invalid_target: "La cible du mouvement est invalide.",
  invalid_quantity: "La quantité saisie est invalide.",
  invalid_note: "Le motif ne doit pas dépasser 1 000 caractères.",
  invalid_product: "Le produit sélectionné est invalide.",
  invalid_variant: "La variante sélectionnée est invalide.",
  product_not_found: "Le produit est introuvable.",
  product_has_variants: "Ce produit possède des variantes. Sélectionnez une variante.",
  variant_not_found: "La variante est introuvable ou inactive.",
  stock_limit: "Cette opération dépasse la quantité maximale autorisée.",
  no_change: "La quantité saisie est identique au stock actuel.",
  stock_update_failed: "Impossible de mettre à jour le stock. Réessayez.",
};

async function InventoryContent({
  searchParams,
}: InventoryPageProps) {
  await connection();

  const user = await requireAdmin();

  const params = await searchParams;

  const [productList, variantList] = await Promise.all([
    db.select().from(products).orderBy(desc(products.createdAt)),
    db.select().from(productVariants),
  ]);

  const inventory = productList.map((product) => {
    const allVariants = variantList.filter(
      (variant) => variant.productId === product.id
    );

    const activeVariants = allVariants.filter(
      (variant) => variant.isActive
    );

    const hasVariants = allVariants.length > 0;

    const stock = hasVariants
      ? activeVariants.reduce((total, variant) => total + variant.stock, 0)
      : product.stock;

    return {
      ...product,
      hasVariants,
      activeVariants,
      stock,
    };
  });

  const totalStock = inventory.reduce(
    (total, product) => total + product.stock,
    0
  );

  const lowStockCount = inventory.reduce((total, product) => {
    if (product.hasVariants) {
      return (
        total +
        product.activeVariants.filter(
          (variant) =>
            variant.stock > 0 && variant.stock <= LOW_STOCK_LIMIT
        ).length
      );
    }

    return (
      total +
      (product.stock > 0 && product.stock <= LOW_STOCK_LIMIT ? 1 : 0)
    );
  }, 0);

  const outOfStockCount = inventory.reduce((total, product) => {
    if (product.hasVariants) {
      return (
        total +
        product.activeVariants.filter((variant) => variant.stock === 0).length
      );
    }

    return total + (product.stock === 0 ? 1 : 0);
  }, 0);

  const formProducts = inventory.map((product) => ({
    id: product.id,
    name: product.name,
    stock: product.stock,
    hasVariants: product.hasVariants,
    variants: product.activeVariants.map((variant) => ({
      id: variant.id,
      size: variant.size,
      color: variant.color,
      stock: variant.stock,
    })),
  }));

  const feedback = params.feedback
    ? feedbackMessages[params.feedback]
    : undefined;

  return (
    <div className="flex min-h-screen bg-[#f5f3ef]">
      <AdminSidebar role={user.role} />

      <main className="min-w-0 flex-1 p-4 sm:p-8">
        <div className="mx-auto max-w-6xl">
          <p className="text-sm text-gray-500">
            Fashion Store / Administration / Stocks
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-semibold">
                Gestion des stocks
              </h1>

              <p className="mt-2 text-sm text-gray-500">
                Suivez les quantités disponibles de vos produits et variantes.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/admin/inventory/history"
                className="rounded-lg bg-black px-5 py-3 text-sm text-white hover:bg-gray-800"
              >
                Historique des stocks
              </Link>

              <Link
                href="/admin/products"
                className="rounded-lg border bg-white px-5 py-3 text-sm hover:bg-gray-50"
              >
                Gestion des produits
              </Link>
            </div>
          </div>

          {feedback ? (
            <div
              role="alert"
              className={`mt-6 rounded-lg border p-4 text-sm ${
                params.feedback === "stock_updated"
                  ? "border-green-200 bg-green-50 text-green-800"
                  : "border-red-200 bg-red-50 text-red-800"
              }`}
            >
              {feedback}
            </div>
          ) : null}

          <StockOperationForm products={formProducts} />

          {/* Statistiques */}
          <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border bg-white p-5">
              <p className="text-sm text-gray-500">Produits enregistrés</p>
              <p className="mt-2 text-3xl font-semibold">
                {productList.length}
              </p>
            </div>

            <div className="rounded-xl border bg-white p-5">
              <p className="text-sm text-gray-500">Unités disponibles</p>
              <p className="mt-2 text-3xl font-semibold">{totalStock}</p>
            </div>

            <div className="rounded-xl border bg-white p-5">
              <p className="text-sm text-gray-500">Stocks faibles</p>
              <p className="mt-2 text-3xl font-semibold text-orange-600">
                {lowStockCount}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Entre 1 et {LOW_STOCK_LIMIT} unités
              </p>
            </div>

            <div className="rounded-xl border bg-white p-5">
              <p className="text-sm text-gray-500">Ruptures de stock</p>
              <p className="mt-2 text-3xl font-semibold text-red-600">
                {outOfStockCount}
              </p>
            </div>
          </section>

          {/* Liste des stocks avec recherche et filtres */}
          <InventoryProductList
            products={inventory.map((product) => ({
              id: product.id,
              name: product.name,
              price: product.price,
              currency: product.currency,
              stock: product.stock,
              hasVariants: product.hasVariants,
              variants: product.activeVariants.map((variant) => ({
                id: variant.id,
                size: variant.size,
                color: variant.color,
                sku: variant.sku,
                stock: variant.stock,
              })),
            }))}
            lowStockLimit={LOW_STOCK_LIMIT}
          />
        </div>
      </main>
    </div>
  );
}

export default function InventoryPage({
  searchParams,
}: InventoryPageProps) {
  return (
    <Suspense fallback={<p className="p-8">Chargement des stocks...</p>}>
      <InventoryContent searchParams={searchParams} />
    </Suspense>
  );
}
