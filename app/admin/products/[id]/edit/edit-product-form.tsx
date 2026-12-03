"use client";

import {
  useActionState,
  useRef,
  useState,
  useTransition,
} from "react";

import { updateProductAction } from "./actions";

import {
  deleteProductImage,
  setPrimaryProductImage,
  reorderProductImages,
} from "./image-actions";

import ProductImageUpload, {
  type UploadedProductImage,
} from "@/components/admin/product-image-upload";

type Category = {
  id: number;
  name: string;
};

type Product = {
  id: number;
  name: string;
  description: string | null;
  price: string;
  compareAtPrice: string;
  currency: "CDF" | "USD";
  categoryId: number | null;
  isActive: boolean;
  stock: number;
};

type ProductImage = {
  id: number;
  url: string;
  fileId: string;
  name: string;
  isPrimary: boolean;
};

type Variant = {
  id: number | null;
  size: string | null;
  color: string | null;
  stock: number;
  isActive: boolean;
};

type Props = {
  product: Product;
  categories: Category[];
  images: ProductImage[];
  variants: Variant[];
};

const initialState = { error: "" };

function combinationKey(size: string | null, color: string | null) {
  return `${(size ?? "").trim().toLowerCase()}::${(color ?? "")
    .trim()
    .toLowerCase()}`;
}

function parseOptions(value: string) {
  return [
    ...new Set(
      value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
    ),
  ];
}

export default function EditProductForm({
  product,
  categories,
  images,
  variants,
}: Props) {
  const [state, formAction, isPending] = useActionState(
    updateProductAction,
    initialState
  );

  const [currentImages, setCurrentImages] = useState(images);
  const [isUpdatingImage, startImageTransition] = useTransition();
  const [imageError, setImageError] = useState("");
  const [newImages, setNewImages] = useState<UploadedProductImage[]>([]);
  const draggedImageId = useRef<number | null>(null);

  const [hasVariants, setHasVariants] = useState(variants.length > 0);
  const [sizesText, setSizesText] = useState(
    [...new Set(variants.map((variant) => variant.size).filter(Boolean))].join(", ")
  );
  const [colorsText, setColorsText] = useState(
    [...new Set(variants.map((variant) => variant.color).filter(Boolean))].join(", ")
  );
  const [currentVariants, setCurrentVariants] = useState<Variant[]>(variants);

  function generateCombinations() {
    const sizes = parseOptions(sizesText);
    const colors = parseOptions(colorsText);

    if (sizes.length === 0 && colors.length === 0) {
      setCurrentVariants((previous) =>
        previous.map((variant) => ({ ...variant, isActive: false }))
      );
      return;
    }

    const combinations: Array<{
      size: string | null;
      color: string | null;
    }> = [];

    const sizeOptions = sizes.length > 0 ? sizes : [null];
    const colorOptions = colors.length > 0 ? colors : [null];

    for (const size of sizeOptions) {
      for (const color of colorOptions) {
        combinations.push({ size, color });
      }
    }

    const existingByKey = new Map(
      currentVariants.map((variant) => [
        combinationKey(variant.size, variant.color),
        variant,
      ])
    );

    const generatedKeys = new Set(
      combinations.map((item) => combinationKey(item.size, item.color))
    );

    const updatedVariants: Variant[] = combinations.map((combination) => {
      const existing = existingByKey.get(
        combinationKey(combination.size, combination.color)
      );

      if (existing) {
        return {
          ...existing,
          size: combination.size,
          color: combination.color,
          isActive: true,
        };
      }

      return {
        id: null,
        size: combination.size,
        color: combination.color,
        stock: 0,
        isActive: true,
      };
    });

    // Garder les anciennes variantes, mais désactiver celles qui
    // ne font plus partie des combinaisons souhaitées.
    for (const variant of currentVariants) {
      const key = combinationKey(variant.size, variant.color);

      if (!generatedKeys.has(key)) {
        updatedVariants.push({
          ...variant,
          isActive: false,
        });
      }
    }

    setCurrentVariants(updatedVariants);
  }

  function updateVariantStock(index: number, stock: number) {
    setCurrentVariants((previous) =>
      previous.map((variant, variantIndex) =>
        variantIndex === index ? { ...variant, stock } : variant
      )
    );
  }

  function toggleVariant(index: number, isActive: boolean) {
    setCurrentVariants((previous) =>
      previous.map((variant, variantIndex) =>
        variantIndex === index ? { ...variant, isActive } : variant
      )
    );
  }

  function handleDeleteImage(imageId: number) {
    const confirmed = window.confirm(
      "Veux-tu vraiment supprimer cette image ?"
    );

    if (!confirmed) return;

    setImageError("");

    startImageTransition(async () => {
      const result = await deleteProductImage(product.id, imageId);

      if (result.error) {
        setImageError(result.error);
        return;
      }

      setCurrentImages((previous) =>
        previous
          .filter((image) => image.id !== imageId)
          .map((image) => ({
            ...image,
            isPrimary:
              result.primaryImageId !== null &&
              image.id === result.primaryImageId,
          }))
      );
    });
  }

  function handleSetPrimary(imageId: number) {
    setImageError("");

    startImageTransition(async () => {
      const result = await setPrimaryProductImage(product.id, imageId);

      if (result.error) {
        setImageError(result.error);
        return;
      }

      setCurrentImages((previous) =>
        previous.map((image) => ({
          ...image,
          isPrimary: image.id === imageId,
        }))
      );
    });
  }

  function handleDrop(targetImageId: number) {
    const sourceImageId = draggedImageId.current;
    draggedImageId.current = null;

    if (
      sourceImageId === null ||
      sourceImageId === targetImageId ||
      isUpdatingImage
    ) {
      return;
    }

    const reorderedImages = [...currentImages];

    const sourceIndex = reorderedImages.findIndex(
      (image) => image.id === sourceImageId
    );

    const targetIndex = reorderedImages.findIndex(
      (image) => image.id === targetImageId
    );

    if (sourceIndex === -1 || targetIndex === -1) return;

    const [movedImage] = reorderedImages.splice(sourceIndex, 1);
    reorderedImages.splice(targetIndex, 0, movedImage);

    setImageError("");

    startImageTransition(async () => {
      const result = await reorderProductImages(
        product.id,
        reorderedImages.map((image) => image.id)
      );

      if (result.error) {
        setImageError(result.error);
        return;
      }

      setCurrentImages(reorderedImages);
    });
  }

  return (
    <main className="max-w-3xl p-8">
      <h1 className="mb-6 text-2xl font-semibold">
        Modifier le produit
      </h1>

      <form action={formAction} className="space-y-5">
        <input type="hidden" name="id" value={product.id} />

        <input
          type="hidden"
          name="hasVariants"
          value={hasVariants ? "true" : "false"}
        />

        <input
          type="hidden"
          name="variants"
          value={JSON.stringify(currentVariants)}
        />

        <div>
          <label className="mb-2 block">Nom du produit *</label>
          <input
            name="name"
            required
            minLength={2}
            defaultValue={product.name}
            className="w-full rounded-lg border p-3"
          />
        </div>

        <div>
          <label className="mb-2 block">Description</label>
          <textarea
            name="description"
            rows={4}
            defaultValue={product.description ?? ""}
            className="w-full rounded-lg border p-3"
          />
        </div>

        <div>
          <label className="mb-2 block">Prix de vente *</label>
          <input
            name="price"
            type="number"
            min="0.01"
            step="0.01"
            required
            defaultValue={product.compareAtPrice || product.price}
            className="w-full rounded-lg border p-3"
          />
        </div>

        <div>
          <label className="mb-2 block">Prix promotionnel</label>
          <input
            name="compareAtPrice"
            type="number"
            min="0.01"
            step="0.01"
            defaultValue={product.compareAtPrice ? product.price : ""}
            className="w-full rounded-lg border p-3"
          />
        </div>

        <div>
          <label className="mb-2 block">Devise *</label>
          <select
            name="currency"
            defaultValue={product.currency}
            className="w-full rounded-lg border p-3"
          >
            <option value="USD">USD ($) - Dollar américain</option>
            <option value="CDF">CDF (FC) - Franc congolais</option>
          </select>
        </div>

        <div>
          <label className="mb-2 block">Catégorie</label>
          <select
            name="categoryId"
            defaultValue={product.categoryId?.toString() ?? ""}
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

        {/* Gestion des variantes */}
        <section className="space-y-4 rounded-xl border p-4">
          <div>
            <h2 className="font-semibold">Tailles et couleurs</h2>
            <p className="text-sm text-gray-500">
              Active cette option si le produit possède plusieurs tailles
              ou couleurs.
            </p>
          </div>

          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={hasVariants}
              onChange={(event) => setHasVariants(event.target.checked)}
              className="h-4 w-4"
            />
            Ce produit possède des variantes
          </label>

          {hasVariants ? (
            <>
              <div>
                <label className="mb-2 block">Tailles</label>
                <input
                  value={sizesText}
                  onChange={(event) => setSizesText(event.target.value)}
                  placeholder="S, M, L, XL"
                  className="w-full rounded-lg border p-3"
                />
              </div>

              <div>
                <label className="mb-2 block">Couleurs</label>
                <input
                  value={colorsText}
                  onChange={(event) => setColorsText(event.target.value)}
                  placeholder="Noir, Blanc, Rouge"
                  className="w-full rounded-lg border p-3"
                />
              </div>

              <button
                type="button"
                onClick={generateCombinations}
                className="rounded-lg border px-4 py-2 text-sm hover:bg-gray-50"
              >
                Générer les combinaisons
              </button>

              <div className="space-y-3">
                <h3 className="font-medium">Variantes et stocks</h3>

                {currentVariants.map((variant, index) => (
                  <div
                    key={variant.id ?? `new-${index}`}
                    className={`grid grid-cols-1 gap-3 rounded-lg border p-3 sm:grid-cols-[1fr_1fr_110px_100px] ${
                      variant.isActive ? "" : "bg-gray-50 opacity-70"
                    }`}
                  >
                    <div>
                      <span className="text-xs text-gray-500">Taille</span>
                      <p>{variant.size || "Non définie"}</p>
                    </div>

                    <div>
                      <span className="text-xs text-gray-500">Couleur</span>
                      <p>{variant.color || "Non définie"}</p>
                    </div>

                    <div>
                      <label className="text-xs text-gray-500">Stock</label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={variant.stock}
                        disabled={!variant.isActive}
                        onChange={(event) =>
                          updateVariantStock(
                            index,
                            Math.max(0, Number(event.target.value))
                          )
                        }
                        className="w-full rounded-lg border p-2"
                      />
                    </div>

                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={variant.isActive}
                        onChange={(event) =>
                          toggleVariant(index, event.target.checked)
                        }
                      />
                      Active
                    </label>
                  </div>
                ))}

                {currentVariants.length === 0 && (
                  <p className="text-sm text-gray-500">
                    Aucune variante. Ajoute des tailles ou couleurs puis
                    génère les combinaisons.
                  </p>
                )}
              </div>

              <p className="text-xs text-gray-500">
                Les variantes désactivées restent conservées dans
                l'historique. Elles ne seront pas proposées à la vente.
              </p>
            </>
          ) : (
            <div>
              <label className="mb-2 block">Stock du produit *</label>
              <input
                name="stock"
                type="number"
                min="0"
                step="1"
                defaultValue={product.stock}
                required
                className="w-full rounded-lg border p-3"
              />
              <p className="mt-1 text-xs text-gray-500">
                Ce stock sera utilisé pour un produit sans variantes.
              </p>
            </div>
          )}
        </section>

        {/* Images existantes */}
        <div className="space-y-3">
          <label className="block font-medium">Images du produit</label>

          <p className="text-sm text-gray-500">
            Fais glisser les images pour modifier leur ordre d'affichage.
          </p>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {currentImages.map((image) => (
              <div
                key={image.id}
                draggable={!isUpdatingImage}
                onDragStart={() => {
                  draggedImageId.current = image.id;
                }}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  handleDrop(image.id);
                }}
                onDragEnd={() => {
                  draggedImageId.current = null;
                }}
                className="cursor-grab space-y-2 rounded-lg border p-2 active:cursor-grabbing"
              >
                <img
                  src={image.url}
                  alt={image.name}
                  draggable={false}
                  className="h-32 w-full rounded-lg object-cover"
                />

                <p className="truncate text-sm">{image.name}</p>

                {image.isPrimary ? (
                  <p className="text-sm font-medium text-green-600">
                    Image principale
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSetPrimary(image.id)}
                    disabled={isUpdatingImage}
                    className="text-sm text-blue-600 hover:underline disabled:opacity-50"
                  >
                    Définir comme principale
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleDeleteImage(image.id)}
                  disabled={isUpdatingImage}
                  className="block text-sm text-red-600 hover:underline disabled:opacity-50"
                >
                  {isUpdatingImage ? "Traitement..." : "Supprimer"}
                </button>
              </div>
            ))}

            {currentImages.length === 0 && (
              <p className="text-sm text-gray-500">
                Aucune image enregistrée.
              </p>
            )}
          </div>

          {imageError && (
            <p className="text-sm text-red-600">{imageError}</p>
          )}
        </div>

        {/* Statut */}
        <div>
          <label className="mb-2 block">Statut</label>
          <select
            name="isActive"
            defaultValue={product.isActive ? "true" : "false"}
            className="w-full rounded-lg border p-3"
          >
            <option value="true">Actif</option>
            <option value="false">Inactif</option>
          </select>
        </div>

        {/* Nouvelles images */}
        <div className="space-y-3">
          <ProductImageUpload onImagesChange={setNewImages} />
          <input
            type="hidden"
            name="newImages"
            value={JSON.stringify(newImages)}
          />
        </div>

        {state?.error && (
          <p className="text-sm text-red-600">{state.error}</p>
        )}

        <button
          type="submit"
          disabled={isPending || isUpdatingImage}
          className="rounded-lg bg-black px-6 py-3 text-white disabled:opacity-50"
        >
          {isPending ? "Enregistrement..." : "Enregistrer les modifications"}
        </button>
      </form>
    </main>
  );
}