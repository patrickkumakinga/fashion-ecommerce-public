
"use server";

import { db } from "@/db";
import { products } from "@/db/schema";
import { requireAdmin } from "@/lib/permissions";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";

export async function toggleProductStatus(formData: FormData) {
  await requireAdmin();

  const productId = Number(formData.get("productId"));

  if (!Number.isSafeInteger(productId) || productId <= 0) {
    throw new Error("Identifiant du produit invalide.");
  }

  const [product] = await db
    .select({
      id: products.id,
      isActive: products.isActive,
    })
    .from(products)
    .where(eq(products.id, productId))
    .limit(1);

  if (!product) {
    throw new Error("Produit introuvable.");
  }

  await db
    .update(products)
    .set({
      isActive: !product.isActive,
      updatedAt: new Date(),
    })
    .where(eq(products.id, productId));

  redirect("/admin/products");
}
