
"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { db } from "@/db";
import {
  products,
  productVariants,
  stockMovements,
} from "@/db/schema";
import { requireAdmin } from "@/lib/permissions";

type StockOperation = "RESTOCK" | "ADJUSTMENT";

type StockTarget = "product" | "variant";

const MAX_STOCK = 2_147_483_647;

function redirectWithFeedback(feedback: string): never {
  redirect(`/admin/inventory?feedback=${feedback}`);
}

export async function updateStockAction(formData: FormData) {
  const admin = await requireAdmin();

  const operation = formData.get("operation") as string;
  const target = formData.get("target") as string;

  const productId = Number(formData.get("productId"));
  const variantId = Number(formData.get("variantId"));
  const quantity = Number(formData.get("quantity"));

  const note = String(formData.get("note") ?? "").trim();

  // Validation des opérations
  if (
    operation !== "RESTOCK" &&
    operation !== "ADJUSTMENT"
  ) {
    redirectWithFeedback("invalid_operation");
  }

  if (target !== "product" && target !== "variant") {
    redirectWithFeedback("invalid_target");
  }

  if (
    !Number.isSafeInteger(quantity) ||
    quantity < 0 ||
    quantity > MAX_STOCK
  ) {
    redirectWithFeedback("invalid_quantity");
  }

  if (operation === "RESTOCK" && quantity <= 0) {
    redirectWithFeedback("invalid_quantity");
  }

  if (note.length > 1000) {
    redirectWithFeedback("invalid_note");
  }

  if (
    !Number.isSafeInteger(productId) ||
    productId <= 0
  ) {
    redirectWithFeedback("invalid_product");
  }

  if (
    target === "variant" &&
    (!Number.isSafeInteger(variantId) || variantId <= 0)
  ) {
    redirectWithFeedback("invalid_variant");
  }

  try {
    await db.transaction(async (tx) => {
      let currentStock: number;
      let productName: string;
      let movementProductId: number;
      let movementVariantId: number | null = null;
      let variantSize: string | null = null;
      let variantColor: string | null = null;

      if (target === "product") {
        const [product] = await tx
          .select()
          .from(products)
          .where(eq(products.id, productId))
          .for("update");

        if (!product) {
          throw new Error("PRODUCT_NOT_FOUND");
        }

        // Un produit avec variantes doit être géré
        // au niveau de chaque variante.
        const [existingVariant] = await tx
          .select({ id: productVariants.id })
          .from(productVariants)
          .where(eq(productVariants.productId, productId))
          .limit(1);

        if (existingVariant) {
          throw new Error("PRODUCT_HAS_VARIANTS");
        }

        currentStock = product.stock;
        productName = product.name;
        movementProductId = product.id;

        const newStock =
          operation === "RESTOCK"
            ? currentStock + quantity
            : quantity;

        if (
          !Number.isSafeInteger(newStock) ||
          newStock > MAX_STOCK
        ) {
          throw new Error("STOCK_LIMIT");
        }

        if (newStock === currentStock) {
          throw new Error("NO_CHANGE");
        }

        await tx
          .update(products)
          .set({
            stock: newStock,
            updatedAt: new Date(),
          })
          .where(eq(products.id, product.id));

        await tx.insert(stockMovements).values({
          productId: movementProductId,
          variantId: null,
          orderId: null,
          userId: admin.id,
          productName,
          variantSize: null,
          variantColor: null,
          type: operation as StockOperation,
          quantityChange: newStock - currentStock,
          stockBefore: currentStock,
          stockAfter: newStock,
          note: note || null,
        });
      } else {
        const [variant] = await tx
          .select()
          .from(productVariants)
          .where(
            and(
              eq(productVariants.id, variantId),
              eq(productVariants.productId, productId),
              eq(productVariants.isActive, true)
            )
          )
          .for("update");

        if (!variant) {
          throw new Error("VARIANT_NOT_FOUND");
        }

        const [product] = await tx
          .select()
          .from(products)
          .where(eq(products.id, variant.productId));

        if (!product) {
          throw new Error("PRODUCT_NOT_FOUND");
        }

        currentStock = variant.stock;
        productName = product.name;
        movementProductId = product.id;
        movementVariantId = variant.id;
        variantSize = variant.size;
        variantColor = variant.color;

        const newStock =
          operation === "RESTOCK"
            ? currentStock + quantity
            : quantity;

        if (
          !Number.isSafeInteger(newStock) ||
          newStock > MAX_STOCK
        ) {
          throw new Error("STOCK_LIMIT");
        }

        if (newStock === currentStock) {
          throw new Error("NO_CHANGE");
        }

        await tx
          .update(productVariants)
          .set({ stock: newStock })
          .where(eq(productVariants.id, variant.id));

        await tx.insert(stockMovements).values({
          productId: movementProductId,
          variantId: movementVariantId,
          orderId: null,
          userId: admin.id,
          productName,
          variantSize,
          variantColor,
          type: operation as StockOperation,
          quantityChange: newStock - currentStock,
          stockBefore: currentStock,
          stockAfter: newStock,
          note: note || null,
        });
      }
    });
  } catch (error) {
    const errorCode =
      error instanceof Error ? error.message : "";

    const feedbackMap: Record<string, string> = {
      PRODUCT_NOT_FOUND: "product_not_found",
      PRODUCT_HAS_VARIANTS: "product_has_variants",
      VARIANT_NOT_FOUND: "variant_not_found",
      STOCK_LIMIT: "stock_limit",
      NO_CHANGE: "no_change",
    };

    redirectWithFeedback(
      feedbackMap[errorCode] ?? "stock_update_failed"
    );
  }

  revalidatePath("/admin/inventory");
  revalidatePath("/admin/inventory/history");
  revalidatePath("/admin/products");

  redirectWithFeedback("stock_updated");
}
