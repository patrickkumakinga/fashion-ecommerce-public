"use client";

import { useState, useTransition } from "react";
import Link from "next/link";

import { useCart } from "@/context/cart-context";
import { createOrder } from "./actions";

import Navbar from "@/components/shop/navbar";

function formatPrice(price: number, currency: string) {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(price);
}

export default function CheckoutPage() {
  const {
    items,
    totalItems,
    totalPrice,
    clearCart,
  } = useCart();

  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");

  const currency = items[0]?.currency ?? "USD";

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900">
      {/* navbar */}
      <Navbar />

      <section className="mx-auto max-w-7xl px-5 py-12">
        <div className="mb-10">
          <h1 className="text-3xl font-bold sm:text-4xl">
            Finaliser ma commande
          </h1>

          <p className="mt-2 text-gray-500">
            Renseignez vos coordonnées pour continuer.
          </p>
        </div>

        {items.length === 0 ? (
          <div className="rounded-2xl bg-white p-10 text-center shadow-sm">
            <h2 className="text-xl font-bold">
              Votre panier est vide
            </h2>

            <Link
              href="/"
              className="mt-6 inline-block rounded-full bg-black px-8 py-3 font-semibold text-white hover:bg-rose-600"
            >
              Retour à la boutique
            </Link>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-3">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                setError("");

                if (items.length === 0) {
                  setError("Votre panier est vide.");
                  return;
                }

                const formData = new FormData(event.currentTarget);

                formData.set(
                  "items",
                  JSON.stringify(
                    items.map((item) => ({
                      id: item.id,
                      variantId: item.variantId,
                      quantity: item.quantity,
                    }))
                  )
                );

                startTransition(async () => {
                  try {
                    const result = await createOrder(formData);

                    if (!result.success) {
                      const message =
                        "message" in result ? result.message : undefined;

                      setError(
                        typeof message === "string" && message
                          ? message
                          : "Une erreur est survenue lors de la commande."
                      );

                      return;
                    }

                    const whatsappUrl =
                      "whatsappUrl" in result
                        ? result.whatsappUrl
                        : undefined;

                    if (typeof whatsappUrl !== "string") {
                      setError("L'adresse WhatsApp est indisponible.");
                      return;
                    }

                    clearCart();
                    window.location.assign(whatsappUrl);
                  } catch (err) {
                    console.error("Erreur checkout :", err);

                    setError(
                      "Une erreur est survenue. Veuillez réessayer."
                    );
                  }
                });
              }}
              className="space-y-6 rounded-2xl bg-white p-6 shadow-sm lg:col-span-2"
            >
              <h2 className="text-xl font-bold">
                Informations de livraison
              </h2>

              <div>
                <label
                  htmlFor="customerName"
                  className="mb-2 block text-sm font-semibold"
                >
                  Nom complet
                </label>

                <input
                  id="customerName"
                  name="customerName"
                  type="text"
                  required
                  minLength={2}
                  maxLength={150}
                  autoComplete="name"
                  placeholder="Votre nom complet"
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-rose-500"
                />
              </div>

              <div>
                <label
                  htmlFor="customerPhone"
                  className="mb-2 block text-sm font-semibold"
                >
                  Numéro de téléphone
                </label>

                <input
                  id="customerPhone"
                  name="customerPhone"
                  type="tel"
                  required
                  minLength={8}
                  maxLength={30}
                  autoComplete="tel"
                  placeholder="+243..."
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-rose-500"
                />
              </div>

              <div>
                <label
                  htmlFor="deliveryAddress"
                  className="mb-2 block text-sm font-semibold"
                >
                  Adresse de livraison
                </label>

                <textarea
                  id="deliveryAddress"
                  name="deliveryAddress"
                  required
                  minLength={5}
                  maxLength={1000}
                  autoComplete="street-address"
                  rows={3}
                  placeholder="Commune, quartier, avenue, numéro..."
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-rose-500"
                />
              </div>

              <div>
                <label
                  htmlFor="city"
                  className="mb-2 block text-sm font-semibold"
                >
                  Ville
                </label>

                <input
                  id="city"
                  name="city"
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  autoComplete="address-level2"
                  placeholder="Exemple : Kinshasa"
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-rose-500"
                />
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-xl bg-red-50 p-4 text-sm text-red-600"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={isPending || items.length === 0}
                className="w-full rounded-full bg-black px-6 py-4 font-semibold text-white transition hover:bg-rose-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isPending
                  ? "Enregistrement de la commande..."
                  : "Confirmer et continuer sur WhatsApp"}
              </button>

              <p className="text-center text-xs leading-5 text-gray-500">
                Votre commande sera enregistrée avant votre redirection
                vers WhatsApp.
              </p>
            </form>

            <aside className="h-fit rounded-2xl bg-white p-6 shadow-sm">
              <h2 className="text-xl font-bold">
                Résumé de la commande
              </h2>

              <div className="my-5 space-y-4">
                {items.map((item) => (
                  <div
                    key={item.cartKey}
                    className="flex justify-between gap-3 text-sm"
                  >
                    <div>
                      <p className="font-medium">{item.name}</p>

                      {(item.variantSize || item.variantColor) && (
                        <p className="mt-1 text-gray-500">
                          {item.variantSize && `Taille : ${item.variantSize}`}
                          {item.variantSize && item.variantColor && " · "}
                          {item.variantColor && `Couleur : ${item.variantColor}`}
                        </p>
                      )}

                      <p className="mt-1 text-gray-500">
                        Quantité : {item.quantity}
                      </p>
                    </div>

                    <p className="font-semibold">
                      {formatPrice(
                        item.price * item.quantity,
                        item.currency
                      )}
                    </p>
                  </div>
                ))}
              </div>

              <div className="border-t pt-5">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">
                    Articles ({totalItems})
                  </span>

                  <span>{formatPrice(totalPrice, currency)}</span>
                </div>

                <div className="mt-4 flex justify-between text-lg font-bold">
                  <span>Total</span>

                  <span className="text-rose-600">
                    {formatPrice(totalPrice, currency)}
                  </span>
                </div>
              </div>

              <p className="mt-5 text-xs leading-5 text-gray-500">
                Les éventuels frais de livraison seront précisés
                avant la finalisation de la commande.
              </p>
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