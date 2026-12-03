
import Link from "next/link";
import { Suspense } from "react";
import { asc, desc, eq, inArray } from "drizzle-orm";

import { db } from "@/db";
import { products, productImages } from "@/db/schema";

import Navbar from "@/components/shop/navbar";

function formatPrice(price: string | number, currency: string) {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(price));
}

// Catalogue : récupération des données depuis PostgreSQL
async function ProductCatalog() {
  const productList = await db
    .select()
    .from(products)
    .where(eq(products.isActive, true))
    .orderBy(desc(products.createdAt));

  const imageList =
    productList.length > 0
      ? await db
          .select()
          .from(productImages)
          .where(
            inArray(
              productImages.productId,
              productList.map((product) => product.id)
            )
          )
          .orderBy(
            asc(productImages.position),
            asc(productImages.id)
          )
      : [];

  // Regrouper les images par produit
  const imagesByProduct = new Map<
    number,
    (typeof imageList)[number][]
  >();

  for (const image of imageList) {
    const existing = imagesByProduct.get(image.productId) ?? [];
    imagesByProduct.set(image.productId, [...existing, image]);
  }

  if (productList.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed py-20 text-center">
        <h3 className="text-xl font-semibold">
          La boutique se prépare !
        </h3>

        <p className="mt-3 text-gray-500">
          Nos produits seront bientôt disponibles.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
      {productList.map((product) => {
        const productImageList =
          imagesByProduct.get(product.id) ?? [];

        const mainImage =
          productImageList.find((image) => image.isPrimary) ??
          productImageList[0];

        const hasDiscount =
          product.compareAtPrice !== null &&
          Number(product.compareAtPrice) > Number(product.price);

        return (
          <Link
            key={product.id}
            href={`/products/${product.slug}`}
            className="group overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-md"
          >
            <div className="relative aspect-[3/4] overflow-hidden rounded-xl bg-gray-100">
              {mainImage ? (
                <img
                  src={mainImage.imageUrl}
                  alt={mainImage.altText ?? product.name}
                 className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-gray-400">
                  Aucune image
                </div>
              )}

              {hasDiscount && (
                <span className="absolute left-3 top-3 rounded-full bg-rose-600 px-3 py-1 text-xs font-semibold text-white">
                  Promotion
                </span>
              )}
            </div>

            <div className="p-3 sm:p-4">
              <h3 className="line-clamp-2 min-h-10 text-sm font-semibold leading-5 group-hover:text-rose-600 sm:text-base">
                {product.name}
              </h3>

              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="font-bold">
                  {formatPrice(product.price, product.currency)}
                </span>

                {hasDiscount && (
                  <span className="text-sm text-gray-400 line-through">
                    {formatPrice(
                      product.compareAtPrice!,
                      product.currency
                    )}
                  </span>
                )}
              </div>

              <p className="mt-3 text-xs font-semibold text-rose-600 sm:text-sm">
                Découvrir le produit →
              </p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col bg-white text-gray-900">
      {/* navbar */}
      <Navbar />

      {/* HERO */}
      <section className="bg-gray-100">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-20 md:grid-cols-2 md:py-28">
          <div>
            <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-rose-600">
              Nouvelle collection
            </p>

            <h1 className="max-w-xl text-4xl font-bold leading-tight sm:text-5xl md:text-6xl">
              Révélez votre style avec élégance.
            </h1>

            <p className="mt-6 max-w-lg text-gray-600">
              Découvrez notre sélection de vêtements, chaussures
              et accessoires pour exprimer votre personnalité.
            </p>

            <Link
              href="#catalogue"
              className="mt-8 inline-block rounded-full bg-black px-8 py-3 font-medium text-white transition hover:bg-rose-600"
            >
              Explorer la boutique
            </Link>
          </div>

          <div className="flex min-h-64 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-100 to-gray-200 p-10">
            <div className="text-center">
              <p className="text-3xl font-bold">Fashion by</p>

              <p className="mt-2 text-4xl font-black text-rose-600">
                S!mpleCode
              </p>

              <p className="mt-4 text-sm tracking-widest text-gray-600">
                STYLE · ÉLÉGANCE · QUALITÉ
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CATALOGUE */}
      <section
        id="catalogue"
        className="mx-auto w-full max-w-7xl flex-1 px-5 py-20"
      >
        <div className="mb-10">
          <p className="text-sm font-semibold uppercase tracking-widest text-rose-600">
            Notre sélection
          </p>

          <h2 className="mt-2 text-3xl font-bold">
            Nos produits
          </h2>

          <p className="mt-2 text-gray-500">
            Découvrez les articles disponibles dans notre boutique.
          </p>
        </div>

        <Suspense
          fallback={
            <div className="py-20 text-center text-gray-500">
              Chargement des produits...
            </div>
          }
        >
          <ProductCatalog />
        </Suspense>
      </section>

      {/* A PROPOS */}
      <section id="apropos" className="bg-gray-100 px-5 py-16">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-2xl font-bold">
            Bienvenue chez Fashion by S!mpleCode
          </h2>

          <p className="mt-4 leading-7 text-gray-600">
            Notre boutique vous propose une sélection de vêtements,
            chaussures et accessoires pour accompagner votre style
            au quotidien.
          </p>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-black px-5 py-8 text-center text-sm text-gray-400">
        <p>
          © 2026 Fashion by S!mpleCode.
          Tous droits réservés.
        </p>
      </footer>
    </main>
  );
}
