"use client";

import { useMemo, useState } from "react";

type InventoryVariant = {
  id: number;
  size: string | null;
  color: string | null;
  sku: string | null;
  stock: number;
};

type InventoryProduct = {
  id: number;
  name: string;
  price: string;
  currency: string;
  stock: number;
  hasVariants: boolean;
  variants: InventoryVariant[];
};

type InventoryProductListProps = {
  products: InventoryProduct[];
  lowStockLimit: number;
};

type StockFilter = "all" | "available" | "low" | "out";

export default function InventoryProductList({
  products,
  lowStockLimit,
}: InventoryProductListProps) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<StockFilter>("all");

  const filteredProducts = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase("fr");

    return products.filter((product) => {
      const matchesSearch = product.name
        .toLocaleLowerCase("fr")
        .includes(normalizedSearch);

      const matchesFilter =
        filter === "all" ||
        (filter === "out" && product.stock === 0) ||
        (filter === "low" &&
          product.stock > 0 &&
          product.stock <= lowStockLimit) ||
        (filter === "available" && product.stock > lowStockLimit);

      return matchesSearch && matchesFilter;
    });
  }, [products, search, filter, lowStockLimit]);

  function stockLabel(stock: number) {
    if (stock === 0) return "Rupture";
    if (stock <= lowStockLimit) return "Stock faible";
    return "Disponible";
  }

  function stockClass(stock: number) {
    if (stock === 0) return "text-red-600";
    if (stock <= lowStockLimit) return "text-orange-600";
    return "text-green-700";
  }

  return (
    <section className="mt-8">
      <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold">Inventaire des produits</h2>
          <p className="mt-1 text-sm text-gray-500">
            Recherchez un produit ou filtrez selon son niveau de stock.
          </p>
        </div>

        <span className="text-sm text-gray-500">
          {filteredProducts.length} sur {products.length} produit(s)
        </span>
      </div>

      <div className="mb-5 grid gap-3 rounded-xl border bg-white p-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="inventory-search"
            className="mb-2 block text-sm font-medium"
          >
            Rechercher un produit
          </label>
          <input
            id="inventory-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Nom du produit..."
            className="w-full rounded-lg border px-4 py-3 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="inventory-filter"
            className="mb-2 block text-sm font-medium"
          >
            Filtrer par disponibilité
          </label>
          <select
            id="inventory-filter"
            value={filter}
            onChange={(event) =>
              setFilter(event.target.value as StockFilter)
            }
            className="w-full rounded-lg border px-4 py-3 text-sm"
          >
            <option value="all">Tous les produits</option>
            <option value="available">Disponibles</option>
            <option value="low">Stocks faibles (1 à {lowStockLimit})</option>
            <option value="out">Ruptures de stock</option>
          </select>
        </div>
      </div>

      {filteredProducts.length === 0 ? (
        <div className="rounded-xl border bg-white p-8 text-center text-gray-500">
          Aucun produit ne correspond à votre recherche ou à ce filtre.
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setFilter("all");
            }}
            className="mt-3 block w-full text-sm font-medium underline"
          >
            Réinitialiser la recherche et les filtres
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredProducts.map((product) => (
            <article
              key={product.id}
              className="overflow-hidden rounded-xl border bg-white"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 p-5">
                <div>
                  <h3 className="font-semibold">{product.name}</h3>

                  <p className="mt-1 text-sm text-gray-500">
                    {product.hasVariants
                      ? "Produit avec variantes"
                      : "Produit simple"}
                    {" · "}
                    {product.price} {product.currency}
                  </p>

                  <p className="mt-2 text-sm">
                    Stock total :{" "}
                    <strong className={stockClass(product.stock)}>
                      {product.stock} unité(s)
                    </strong>
                    <span
                      className={`ml-2 inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                        product.stock === 0
                          ? "bg-red-50 text-red-700"
                          : product.stock <= lowStockLimit
                            ? "bg-orange-50 text-orange-700"
                            : "bg-green-50 text-green-700"
                      }`}
                    >
                      {stockLabel(product.stock)}
                    </span>
                  </p>
                </div>

                <a
                  href={`/admin/products/${product.id}/edit`}
                  className="text-sm font-medium underline"
                >
                  Modifier le produit
                </a>
              </div>

              {product.hasVariants && (
                <div className="overflow-x-auto border-t">
                  <table className="w-full min-w-[600px] text-left text-sm">
                    <thead className="bg-gray-50 text-gray-500">
                      <tr>
                        <th className="px-5 py-3">Taille</th>
                        <th className="px-5 py-3">Couleur</th>
                        <th className="px-5 py-3">SKU</th>
                        <th className="px-5 py-3">Stock</th>
                        <th className="px-5 py-3">Statut</th>
                      </tr>
                    </thead>

                    <tbody>
                      {product.variants.length === 0 ? (
                        <tr>
                          <td
                            colSpan={5}
                            className="px-5 py-5 text-gray-500"
                          >
                            Aucune variante active.
                          </td>
                        </tr>
                      ) : (
                        product.variants.map((variant) => (
                          <tr key={variant.id} className="border-t">
                            <td className="px-5 py-3">
                              {variant.size || "—"}
                            </td>
                            <td className="px-5 py-3">
                              {variant.color || "—"}
                            </td>
                            <td className="px-5 py-3">
                              {variant.sku || "—"}
                            </td>
                            <td className={`px-5 py-3 font-semibold ${stockClass(variant.stock)}`}>
                              {variant.stock}
                            </td>
                            <td className="px-5 py-3">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                                  variant.stock === 0
                                    ? "bg-red-50 text-red-700"
                                    : variant.stock <= lowStockLimit
                                      ? "bg-orange-50 text-orange-700"
                                      : "bg-green-50 text-green-700"
                                }`}
                              >
                                {stockLabel(variant.stock)}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
