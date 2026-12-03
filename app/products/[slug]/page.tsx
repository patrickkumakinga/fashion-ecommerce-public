
import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq, and } from "drizzle-orm";

import { db } from "@/db";
import {
  products,
  productImages,
  productVariants,
} from "@/db/schema";

import ProductGallery from "@/components/shop/product-gallery";
import AddToCartButton from "@/components/shop/add-to-cart-button";
import Navbar from "@/components/shop/navbar";

type Props = {
  params: Promise<{ slug: string }>;
};

function formatPrice(price: string, currency: string) {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(price));
}

export default async function ProductDetailsPage({
  params,
}: Props) {
  const { slug } = await params;

  const [product] = await db
    .select()
    .from(products)
    .where(eq(products.slug, slug))
    .limit(1);

  if (!product || !product.isActive) {
    notFound();
  }

  const imageList = await db
    .select()
    .from(productImages)
    .where(eq(productImages.productId, product.id))
    .orderBy(
      asc(productImages.position),
      asc(productImages.id)
    );

  const variantList = await db
    .select({
      id: productVariants.id,
      size: productVariants.size,
      color: productVariants.color,
      stock: productVariants.stock,
    })
    .from(productVariants)
    .where(
      and(
        eq(productVariants.productId, product.id),
        eq(productVariants.isActive, true)
      )
    )
    .orderBy(asc(productVariants.id));

  const hasVariants = variantList.length > 0;

  const hasDiscount =
    product.compareAtPrice !== null &&
    Number(product.compareAtPrice) > Number(product.price);

  const primaryImage =
    imageList.find((image) => image.isPrimary) ?? imageList[0];

  return (
    <main className="flex min-h-screen flex-col bg-white text-gray-900">

      {/* NAVBAR */}
      <Navbar />

      {/* BREADCRUMB */}
      <div className="mx-auto w-full max-w-7xl px-5 py-6 text-sm text-gray-500">
        <Link href="/" className="hover:text-rose-600">
          Accueil
        </Link>

        <span className="mx-2">/</span>

        <span className="text-gray-900">{product.name}</span>
      </div>

      {/* PRODUCT DETAILS */}
      <section className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 gap-6 px-4 pb-16 sm:gap-10 sm:px-5 md:grid-cols-2 md:gap-16">

        <ProductGallery
          productName={product.name}
          images={imageList.map((image) => ({
            id: image.id,
            url: image.imageUrl,
            alt: image.altText ?? product.name,
            isPrimary: image.isPrimary,
          }))}
        />

        <div className="py-2 sm:py-4">

          <p className="text-sm font-semibold uppercase tracking-widest text-rose-600">
            Fashion by S!mpleCode
          </p>

          <h1 className="mt-3 text-2xl font-bold leading-tight sm:mt-4 sm:text-4xl">
            {product.name}
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-3 sm:mt-6">
            <span className="text-2xl font-bold sm:text-3xl">
              {formatPrice(product.price, product.currency)}
            </span>

            {hasDiscount && (
              <>
                <span className="text-lg text-gray-400 line-through">
                  {formatPrice(
                    product.compareAtPrice!,
                    product.currency
                  )}
                </span>

                <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-600">
                  Promotion
                </span>
              </>
            )}
          </div>

          <div className="my-8 border-t" />

          <h2 className="font-semibold">Description</h2>

          <p className="mt-3 whitespace-pre-line leading-7 text-gray-600">
            {product.description || "Aucune description disponible."}
          </p>

          <div className="my-8 border-t" />

          {hasVariants ? (
            <AddToCartButton
              id={product.id}
              name={product.name}
              slug={product.slug}
              price={Number(product.price)}
              currency={product.currency}
              imageUrl={primaryImage?.imageUrl ?? null}
              variants={variantList}
            />
          ) : (
            <AddToCartButton
              id={product.id}
              name={product.name}
              slug={product.slug}
              price={Number(product.price)}
              currency={product.currency}
              imageUrl={primaryImage?.imageUrl ?? null}
              stock={product.stock}
              variants={[]}
            />
          )}

          <Link
            href="/"
            className="mt-4 inline-block text-sm font-medium text-gray-600 hover:text-rose-600"
          >
            ← Continuer mes achats
          </Link>

        </div>
      </section>

      {/* FOOTER */}
      <footer className="mt-auto bg-black px-5 py-8 text-center text-sm text-gray-400">
        © 2026 Fashion by S!mpleCode.
        Tous droits réservés.
      </footer>

    </main>
  );
}
