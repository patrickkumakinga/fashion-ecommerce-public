
"use client";

import { useActionState, useState } from "react";
import { createProductAction } from "./actions";
import Link from "next/link";

import ProductImageUpload, {
  type UploadedProductImage,
} from "@/components/admin/product-image-upload";

type Category = {
  id: number;
  name: string;
};

type Variant = {
  size: string | null;
  color: string | null;
  stock: number;
};

type Props = {
  categories: Category[];
};

const initialState = {
  error: "",
};

function parseValues(value: string): string[] {
  return [
    ...new Set(
      value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
    ),
  ];
}

export default function ProductForm({ categories }: Props) {
  const [state, formAction, isPending] = useActionState(
    createProductAction,
    initialState
  );

  const [images, setImages] = useState<UploadedProductImage[]>([]);
  const [hasVariants, setHasVariants] = useState(false);

  const [sizesText, setSizesText] = useState("");
  const [colorsText, setColorsText] = useState("");

  const [variants, setVariants] = useState<Variant[]>([]);
  const [variantError, setVariantError] = useState("");

  function generateVariants() {
    const sizes = parseValues(sizesText);
    const colors = parseValues(colorsText);

    if (sizes.length === 0 && colors.length === 0) {
      setVariantError(
        "Saisissez au moins une taille ou une couleur."
      );
      return;
    }

    const combinations: Variant[] = [];

    const sizeOptions = sizes.length > 0 ? sizes : [null];
    const colorOptions = colors.length > 0 ? colors : [null];

    for (const size of sizeOptions) {
      for (const color of colorOptions) {
        const existing = variants.find(
          (variant) =>
            variant.size === size &&
            variant.color === color
        );

        combinations.push({
          size,
          color,
          stock: existing?.stock ?? 0,
        });
      }
    }

    setVariants(combinations);
    setVariantError("");
  }

  function updateVariantStock(index: number, stock: number) {
    setVariants((previous) =>
      previous.map((variant, i) =>
        i === index ? { ...variant, stock } : variant
      )
    );
  }

  function removeVariant(index: number) {
    setVariants((previous) =>
      previous.filter((_, i) => i !== index)
    );
  }

  return (
    <main className="max-w-3xl p-8">
      <Link
        href="/admin/products"
        className="mb-6 inline-flex items-center text-sm text-gray-600 hover:text-black"
      >
        ← Retour aux produits
      </Link>

      <h1 className="mb-6 text-2xl font-semibold">
        Ajouter un produit
      </h1>

      <form action={formAction} className="space-y-6">

        {/* NOM */}
        <div>
          <label className="mb-2 block">
            Nom du produit *
          </label>

          <input
            name="name"
            required
            minLength={2}
            className="w-full rounded-lg border p-3"
          />
        </div>

        {/* DESCRIPTION */}
        <div>
          <label className="mb-2 block">
            Description
          </label>

          <textarea
            name="description"
            rows={4}
            className="w-full rounded-lg border p-3"
          />
        </div>

        {/* PRIX */}
        <div>
          <label className="mb-2 block">
            Prix de vente *
          </label>

          <input
            name="price"
            type="number"
            min="0.01"
            step="0.01"
            required
            className="w-full rounded-lg border p-3"
          />
        </div>

        {/* DEVISE */}
        <div>
          <label className="mb-2 block">
            Devise *
          </label>

          <select
            name="currency"
            defaultValue="USD"
            required
            className="w-full rounded-lg border p-3"
          >
            <option value="USD">
              USD ($) - Dollar américain
            </option>

            <option value="CDF">
              CDF (FC) - Franc congolais
            </option>
          </select>
        </div>

        {/* PRIX PROMOTIONNEL */}
        <div>
          <label className="mb-2 block">
            Prix promotionnel
          </label>

          <input
            name="compareAtPrice"
            type="number"
            min="0.01"
            step="0.01"
            className="w-full rounded-lg border p-3"
          />
        </div>

        {/* CATÉGORIE */}
        <div>
          <label className="mb-2 block">
            Catégorie
          </label>

          <select
            name="categoryId"
            defaultValue=""
            className="w-full rounded-lg border p-3"
          >
            <option value="">Sans catégorie</option>

            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        {/* TYPE DE PRODUIT */}
        <section className="space-y-4 rounded-xl border p-5">
          <h2 className="text-lg font-semibold">
            Gestion du stock
          </h2>

          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={hasVariants}
              onChange={(event) => {
                setHasVariants(event.target.checked);
                setVariantError("");
              }}
              className="h-4 w-4"
            />

            <span className="font-medium">
              Ce produit possède des variantes
            </span>
          </label>

          <input
            type="hidden"
            name="hasVariants"
            value={hasVariants ? "true" : "false"}
          />

          {hasVariants ? (
            <div className="space-y-5">

              {/* TAILLES */}
              <div>
                <label className="mb-2 block font-medium">
                  Tailles disponibles
                </label>

                <input
                  value={sizesText}
                  onChange={(event) =>
                    setSizesText(event.target.value)
                  }
                  placeholder="Exemple : S, M, L, XL, XXL"
                  className="w-full rounded-lg border p-3"
                />

                <p className="mt-1 text-xs text-gray-500">
                  Séparez les tailles par des virgules.
                </p>
              </div>

              {/* COULEURS */}
              <div>
                <label className="mb-2 block font-medium">
                  Couleurs disponibles
                </label>

                <input
                  value={colorsText}
                  onChange={(event) =>
                    setColorsText(event.target.value)
                  }
                  placeholder="Exemple : Noir, Blanc, Rouge"
                  className="w-full rounded-lg border p-3"
                />

                <p className="mt-1 text-xs text-gray-500">
                  Séparez les couleurs par des virgules.
                </p>
              </div>

              <button
                type="button"
                onClick={generateVariants}
                className="rounded-lg bg-blue-600 px-5 py-3 text-white hover:bg-blue-700"
              >
                Générer les variantes
              </button>

              {variantError && (
                <p className="text-sm text-red-600">
                  {variantError}
                </p>
              )}

              {/* LISTE DES VARIANTES */}
              {variants.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold">
                      Variantes générées
                    </h3>

                    <span className="text-sm text-gray-500">
                      {variants.length} variante(s)
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b text-left">
                          <th className="p-2">Taille</th>
                          <th className="p-2">Couleur</th>
                          <th className="p-2">Stock</th>
                          <th className="p-2">Action</th>
                        </tr>
                      </thead>

                      <tbody>
                        {variants.map((variant, index) => (
                          <tr
                            key={`${variant.size}-${variant.color}`}
                            className="border-b"
                          >
                            <td className="p-2">
                              {variant.size ?? "Unique"}
                            </td>

                            <td className="p-2">
                              {variant.color ?? "Non applicable"}
                            </td>

                            <td className="p-2">
                              <input
                                type="number"
                                min="0"
                                step="1"
                                required
                                value={variant.stock}
                                onChange={(event) =>
                                  updateVariantStock(
                                    index,
                                    Math.max(
                                      0,
                                      Number(event.target.value)
                                    )
                                  )
                                }
                                className="w-20 rounded border p-2"
                              />
                            </td>

                            <td className="p-2">
                              <button
                                type="button"
                                onClick={() =>
                                  removeVariant(index)
                                }
                                className="text-red-600 hover:underline"
                              >
                                Retirer
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <input
                type="hidden"
                name="variants"
                value={JSON.stringify(variants)}
              />
            </div>
          ) : (
            <div>
              <label className="mb-2 block font-medium">
                Stock initial *
              </label>

              <input
                name="stock"
                type="number"
                min="0"
                step="1"
                defaultValue="0"
                required
                className="w-full rounded-lg border p-3"
              />

              <p className="mt-1 text-xs text-gray-500">
                Quantité disponible pour ce produit.
              </p>
            </div>
          )}
        </section>

        {/* STATUT */}
        <div>
          <label className="mb-2 block">
            Statut
          </label>

          <select
            name="isActive"
            defaultValue="true"
            className="w-full rounded-lg border p-3"
          >
            <option value="true">Actif</option>
            <option value="false">Inactif</option>
          </select>
        </div>

        {/* IMAGES */}
        <div className="space-y-3">
          <ProductImageUpload onImagesChange={setImages} />

          <input
            type="hidden"
            name="images"
            value={JSON.stringify(images)}
          />
        </div>

        {/* ERREURS */}
        {state?.error && (
          <p className="text-sm text-red-600">
            {state.error}
          </p>
        )}

        {/* ENREGISTRER */}
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-black px-6 py-3 text-white disabled:opacity-50"
        >
          {isPending
            ? "Enregistrement..."
            : "Enregistrer le produit"}
        </button>
      </form>
    </main>
  );
}
