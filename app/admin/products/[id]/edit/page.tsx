import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";

import { db } from "@/db";
import {
  products,
  categories,
  productImages,
  productVariants,
} from "@/db/schema";
import { requireAdmin } from "@/lib/permissions";
import EditProductForm from "./edit-product-form";

type Props = {
  params: Promise<{ id: string }>;
};

async function EditProductContent({ params }: Props) {
  await connection();
  await requireAdmin();

  const { id } = await params;
  const productId = Number(id);

  if (!Number.isSafeInteger(productId) || productId <= 0) {
    notFound();
  }

  const [product] = await db
    .select()
    .from(products)
    .where(eq(products.id, productId))
    .limit(1);

  if (!product) {
    notFound();
  }

  const categoryList = await db
    .select({
      id: categories.id,
      name: categories.name,
    })
    .from(categories);

  const imageList = await db
    .select()
    .from(productImages)
    .where(eq(productImages.productId, productId))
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
      isActive: productVariants.isActive,
    })
    .from(productVariants)
    .where(eq(productVariants.productId, productId))
    .orderBy(asc(productVariants.id));

  const currency = product.currency === "CDF" ? "CDF" : "USD";

  return (
    <EditProductForm
      product={{
        ...product,
        price: String(product.price),
        compareAtPrice: product.compareAtPrice
          ? String(product.compareAtPrice)
          : "",
        currency,
      }}
      categories={categoryList}
      images={imageList.map((image) => ({
        id: image.id,
        url: image.imageUrl,
        fileId: image.fileId ?? "",
        name: image.altText ?? product.name,
        isPrimary: image.isPrimary,
      }))}
      variants={variantList}
    />
  );
}

export default function EditProductPage(props: Props) {
  return (
    <Suspense fallback={<p className="p-8">Chargement du produit...</p>}>
      <EditProductContent {...props} />
    </Suspense>
  );
}