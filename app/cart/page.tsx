"use client";

import Link from "next/link";
import { useCart } from "@/context/cart-context";

import Navbar from "@/components/shop/navbar";

function formatPrice(price: number, currency: string) {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(price);
}

export default function CartPage() {
  const {
    items,
    updateQuantity,
    removeItem,
    clearCart,
    totalItems,
    totalPrice,
  } = useCart();

  const currency = items[0]?.currency ?? "USD";

  return (
    <main className="flex min-h-screen flex-col bg-gray-50 text-gray-900">
      {/* navbar */}
      <Navbar />

      <section className="mx-auto w-full max-w-7xl flex-1 px-5 py-12">
        <div className="mb-10">
          <h1 className="text-3xl font-bold sm:text-4xl">
            Mon panier
          </h1>

          <p className="mt-2 text-gray-500">
            {totalItems} article(s) dans votre panier
          </p>
        </div>

        {items.length === 0 ? (
          <div className="rounded-2xl bg-white px-6 py-16 text-center shadow-sm">
            <div className="text-5xl">🛍️</div>

            <h2 className="mt-5 text-xl font-bold">
              Votre panier est vide
            </h2>

            <p className="mt-2 text-gray-500">
              Découvrez nos produits et trouvez votre prochain coup de cœur.
            </p>

            <Link
              href="/"
              className="mt-7 inline-block rounded-full bg-black px-8 py-3 font-semibold text-white transition hover:bg-rose-600"
            >
              Découvrir la boutique
            </Link>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-3">
            <div className="space-y-5 lg:col-span-2">
              {items.map((item) => (
                <div
                  key={item.cartKey}
                  className="flex flex-col gap-5 rounded-2xl bg-white p-5 shadow-sm sm:flex-row"
                >
                  <div className="h-36 w-full shrink-0 overflow-hidden rounded-xl bg-gray-100 sm:w-32">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-3xl">
                        🛍️
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <Link
                        href={`/products/${item.slug}`}
                        className="text-lg font-bold hover:text-rose-600"
                      >
                        {item.name}
                      </Link>

                      {(item.variantSize || item.variantColor) && (
                        <p className="mt-1 text-sm text-gray-500">
                          {item.variantSize && `Taille : ${item.variantSize}`}
                          {item.variantSize && item.variantColor && " · "}
                          {item.variantColor && `Couleur : ${item.variantColor}`}
                        </p>
                      )}

                      <p className="mt-2 font-semibold">
                        {formatPrice(item.price, item.currency)}
                      </p>

                      <p className="mt-1 text-xs text-gray-500">
                        Stock disponible : {item.stock}
                      </p>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center rounded-full border">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.cartKey, item.quantity - 1)
                          }
                          disabled={item.quantity <= 1}
                          className="px-4 py-2 text-lg disabled:opacity-30"
                          aria-label={`Diminuer la quantité de ${item.name}`}
                        >
                          −
                        </button>

                        <span className="min-w-8 text-center font-semibold">
                          {item.quantity}
                        </span>

                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.cartKey, item.quantity + 1)
                          }
                          disabled={item.quantity >= item.stock}
                          className="px-4 py-2 text-lg disabled:opacity-30"
                          aria-label={`Augmenter la quantité de ${item.name}`}
                        >
                          +
                        </button>
                      </div>

                      <p className="font-bold">
                        {formatPrice(
                          item.price * item.quantity,
                          item.currency
                        )}
                      </p>

                      <button
                        type="button"
                        onClick={() => removeItem(item.cartKey)}
                        className="text-sm font-medium text-rose-600 hover:underline"
                      >
                        Supprimer
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={clearCart}
                className="text-sm font-medium text-gray-500 hover:text-rose-600"
              >
                Vider le panier
              </button>
            </div>

            <aside className="h-fit rounded-2xl bg-white p-6 shadow-sm">
              <h2 className="text-xl font-bold">
                Résumé de la commande
              </h2>

              <div className="my-6 border-t" />

              <div className="flex justify-between text-sm">
                <span className="text-gray-500">
                  Articles ({totalItems})
                </span>

                <span>{formatPrice(totalPrice, currency)}</span>
              </div>

              <div className="my-5 border-t" />

              <div className="flex justify-between text-lg font-bold">
                <span>Total</span>

                <span className="text-rose-600">
                  {formatPrice(totalPrice, currency)}
                </span>
              </div>

              <p className="mt-4 text-xs leading-5 text-gray-500">
                Les frais de livraison et les éventuels frais supplémentaires
                seront précisés avant la validation de la commande.
              </p>

              <Link
                href="/checkout"
                className="mt-7 block w-full rounded-full bg-black px-6 py-4 text-center font-semibold text-white transition hover:bg-rose-600"
              >
                Passer la commande
              </Link>

              <Link
                href="/"
                className="mt-4 block text-center text-sm font-medium text-gray-500 hover:text-rose-600"
              >
                Continuer mes achats
              </Link>
            </aside>
          </div>
        )}
      </section>

      <footer className="bg-black px-5 py-8 text-center text-sm text-gray-400">
        © 2026 Fashion by S!mpleCode. Tous droits réservés.
      </footer>
    </main>
  );
}