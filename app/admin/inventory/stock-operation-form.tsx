"use client";

import { useState } from "react";
import { updateStockAction } from "./actions";

type VariantOption = {
  id: number;
  size: string | null;
  color: string | null;
  stock: number;
};

type ProductOption = {
  id: number;
  name: string;
  stock: number;
  hasVariants: boolean;
  variants: VariantOption[];
};

type StockOperationFormProps = {
  products: ProductOption[];
};

export default function StockOperationForm({
  products,
}: StockOperationFormProps) {
  const [productId, setProductId] = useState(
    products[0] ? String(products[0].id) : ""
  );
  const [variantId, setVariantId] = useState("");

  const selectedProduct = products.find(
    (product) => String(product.id) === productId
  );

  const variants = selectedProduct?.variants ?? [];

  function handleProductChange(value: string) {
    setProductId(value);
    setVariantId("");
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    const form = event.currentTarget;
    const data = new FormData(form);
    const operation = data.get("operation");
    const quantity = data.get("quantity");

    const operationLabel =
      operation === "RESTOCK" ? "réapprovisionner" : "ajuster le stock de";

    const confirmed = window.confirm(
      `Confirmer l'opération : ${operationLabel} ${selectedProduct?.name ?? "ce produit"} avec la quantité ${quantity} ?`
    );

    if (!confirmed) {
      event.preventDefault();
    }
  }

  return (
    <section className="mt-8 rounded-xl border bg-white p-5">
      <h2 className="text-xl font-semibold">Gestion manuelle du stock</h2>
      <p className="mt-1 text-sm text-gray-500">
        Réapprovisionnez un produit ou corrigez sa quantité après un inventaire.
      </p>

      {products.length === 0 ? (
        <p className="mt-4 text-sm text-gray-500">
          Ajoutez d'abord un produit pour gérer son stock.
        </p>
      ) : (
        <form
          action={updateStockAction}
          onSubmit={handleSubmit}
          className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          <div>
            <label htmlFor="stock-product" className="mb-2 block text-sm font-medium">
              Produit
            </label>
            <select
              id="stock-product"
              name="productId"
              value={productId}
              onChange={(event) => handleProductChange(event.target.value)}
              required
              className="w-full rounded-lg border px-4 py-3 text-sm"
            >
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name}
                </option>
              ))}
            </select>
          </div>

          <input
            type="hidden"
            name="target"
            value={selectedProduct?.hasVariants ? "variant" : "product"}
          />

          {selectedProduct?.hasVariants ? (
            <div>
              <label htmlFor="stock-variant" className="mb-2 block text-sm font-medium">
                Variante
              </label>
              <select
                id="stock-variant"
                name="variantId"
                value={variantId}
                onChange={(event) => setVariantId(event.target.value)}
                required
                className="w-full rounded-lg border px-4 py-3 text-sm"
              >
                <option value="">Sélectionner une variante</option>
                {variants.map((variant) => (
                  <option key={variant.id} value={variant.id}>
                    {[variant.size, variant.color].filter(Boolean).join(" / ") || `Variante #${variant.id}`}
                    {" — Stock : "}
                    {variant.stock}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div>
            <label htmlFor="stock-operation" className="mb-2 block text-sm font-medium">
              Opération
            </label>
            <select
              id="stock-operation"
              name="operation"
              defaultValue="RESTOCK"
              className="w-full rounded-lg border px-4 py-3 text-sm"
            >
              <option value="RESTOCK">Réapprovisionnement</option>
              <option value="ADJUSTMENT">Ajustement du stock</option>
            </select>
          </div>

          <div>
            <label htmlFor="stock-quantity" className="mb-2 block text-sm font-medium">
              Quantité
            </label>
            <input
              id="stock-quantity"
              name="quantity"
              type="number"
              min="0"
              step="1"
              required
              placeholder="Ex. 10"
              className="w-full rounded-lg border px-4 py-3 text-sm"
            />
            <p className="mt-1 text-xs text-gray-500">
              En ajustement, indiquez le nouveau stock total.
            </p>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="stock-note" className="mb-2 block text-sm font-medium">
              Motif (facultatif)
            </label>
            <input
              id="stock-note"
              name="note"
              type="text"
              maxLength={1000}
              placeholder="Ex. Réception de marchandises ou inventaire physique"
              className="w-full rounded-lg border px-4 py-3 text-sm"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={
                !selectedProduct ||
                (selectedProduct.hasVariants &&
                  (!variantId || variants.length === 0))
              }
              className="w-full rounded-lg bg-black px-5 py-3 text-sm font-medium text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Enregistrer le mouvement
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
