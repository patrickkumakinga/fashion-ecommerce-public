"use client";

import { useMemo, useState } from "react";
import { useCart } from "@/context/cart-context";

type Variant = {
  id: number;
  size: string | null;
  color: string | null;
  stock: number;
};

type Props = {
  id: number;
  name: string;
  slug: string;
  price: number;
  currency: string;
  imageUrl: string | null;
  stock?: number;
  variants: Variant[];
};

export default function AddToCartButton(props: Props) {
  const { addItem } = useCart();

  const sizes = useMemo(
    () => [...new Set(props.variants.map((v) => v.size).filter((v): v is string => Boolean(v)))],
    [props.variants]
  );

  const colors = useMemo(
    () => [...new Set(props.variants.map((v) => v.color).filter((v): v is string => Boolean(v)))],
    [props.variants]
  );

  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [added, setAdded] = useState(false);
  const [error, setError] = useState("");

  const hasVariants = props.variants.length > 0;

  const selectedVariant = hasVariants
    ? props.variants.find(
        (variant) =>
          (sizes.length === 0 || variant.size === selectedSize) &&
          (colors.length === 0 || variant.color === selectedColor)
      )
    : undefined;

  const hasSelection =
    (!sizes.length || Boolean(selectedSize)) &&
    (!colors.length || Boolean(selectedColor));

  const isAvailable = hasVariants
    ? Boolean(selectedVariant && selectedVariant.stock > 0)
    : (props.stock ?? 0) > 0;

  function handleAddToCart() {
    setError("");
    setAdded(false);

    if (hasVariants && !hasSelection) {
      setError("Veuillez choisir les options du produit.");
      return;
    }

    if (hasVariants && !selectedVariant) {
      setError("Cette combinaison n'est pas disponible.");
      return;
    }

    if (!isAvailable) {
      setError("Cette variante est actuellement en rupture de stock.");
      return;
    }

    const success = addItem({
      id: props.id,
      name: props.name,
      slug: props.slug,
      price: props.price,
      currency: props.currency,
      imageUrl: props.imageUrl,
      stock: selectedVariant?.stock ?? props.stock ?? 0,
      variantId: selectedVariant?.id ?? null,
      variantSize: selectedVariant?.size ?? null,
      variantColor: selectedVariant?.color ?? null,
    });

    if (!success) {
      setError("La quantité maximale disponible est déjà dans votre panier.");
      return;
    }

    setAdded(true);
  }

  return (
    <div className="mt-6 space-y-6 sm:mt-8">
      {hasVariants && (
        <>
          {sizes.length > 0 && (
            <div>
              <h3 className="mb-3 font-semibold">Choisir une taille</h3>

              <div className="flex flex-wrap gap-2">
                {sizes.map((size) => {
                  const available = props.variants.some(
                    (variant) =>
                      variant.size === size &&
                      (colors.length === 0 ||
                        !selectedColor ||
                        variant.color === selectedColor) &&
                      variant.stock > 0
                  );

                  return (
                    <button
                      key={size}
                      type="button"
                      disabled={!available}
                      onClick={() => {
                        setSelectedSize(size);
                        setAdded(false);
                        setError("");
                      }}
                      className={`min-h-11 min-w-12 rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                        selectedSize === size
                          ? "border-black bg-black text-white"
                          : "border-gray-300"
                      } disabled:cursor-not-allowed disabled:opacity-30`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {colors.length > 0 && (
            <div>
              <h3 className="mb-3 font-semibold">Choisir une couleur</h3>

              <div className="flex flex-wrap gap-2">
                {colors.map((color) => {
                  const available = props.variants.some(
                    (variant) =>
                      variant.color === color &&
                      (sizes.length === 0 ||
                        !selectedSize ||
                        variant.size === selectedSize) &&
                      variant.stock > 0
                  );

                  return (
                    <button
                      key={color}
                      type="button"
                      disabled={!available}
                      onClick={() => {
                        setSelectedColor(color);
                        setAdded(false);
                        setError("");
                      }}
                      className={`min-h-11 rounded-xl border px-4 py-2 text-sm font-medium transition ${
                        selectedColor === color
                          ? "border-black bg-black text-white"
                          : "border-gray-300"
                      } disabled:cursor-not-allowed disabled:opacity-30`}
                    >
                      {color}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {selectedVariant && (
            <p className="rounded-lg bg-gray-50 px-4 py-3 text-sm text-gray-600">
              Stock disponible : {selectedVariant.stock}
            </p>
          )}
        </>
      )}

      {!hasVariants && (
        <p className="rounded-lg bg-gray-50 px-4 py-3 text-sm text-gray-600">
          {(props.stock ?? 0) > 0
            ? `Stock disponible : ${props.stock}`
            : "Produit actuellement indisponible."}
        </p>
      )}

      <button
        type="button"
        onClick={handleAddToCart}
        disabled={!isAvailable}
        className="min-h-14 w-full rounded-full bg-black px-6 py-4 text-base font-bold text-white shadow-sm transition hover:bg-rose-600 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-gray-400"
      >
        {added ? "✓ Ajouter encore au panier" : "Ajouter au panier"}
      </button>

      {error && (
        <p className="text-center text-sm text-red-600" role="alert">
          {error}
        </p>
      )}

      {added && (
        <p
          className="text-center text-sm font-medium text-green-600"
          aria-live="polite"
        >
          Produit ajouté au panier !
        </p>
      )}
    </div>
  );
}