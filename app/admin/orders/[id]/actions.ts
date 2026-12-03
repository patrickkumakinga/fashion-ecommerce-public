
"use server";

import { and, eq, gte, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { db } from "@/db";
import {
  orders,
  orderItems,
  products,
  productVariants,
  stockMovements,
} from "@/db/schema";
import { requireAdmin } from "@/lib/permissions";

const statusSchema = z.enum([
  "CONFIRMED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
]);

export async function updateOrderStatusAction(formData: FormData) {
  const admin = await requireAdmin();

  const parsed = z.object({
    orderId: z.coerce.number().int().positive(),
    status: statusSchema,
  }).safeParse({
    orderId: formData.get("orderId"),
    status: formData.get("status"),
  });

  if (!parsed.success) {
    redirect("/admin/orders");
  }

  const { orderId, status: newStatus } = parsed.data;

  let feedback: string | null = null;

  try {
    await db.transaction(async (tx) => {
      const [order] = await tx
        .select()
        .from(orders)
        .where(eq(orders.id, orderId))
        .for("update");

      if (!order) {
        throw new Error("Commande introuvable.");
      }

      const currentStatus = order.status;

      if (currentStatus === newStatus) {
        return;
      }

      const allowedTransitions: Record<string, string[]> = {
        PENDING: ["CONFIRMED", "CANCELLED"],
        CONFIRMED: ["SHIPPED", "CANCELLED"],
        SHIPPED: ["DELIVERED"],
        DELIVERED: [],
        CANCELLED: [],
      };

      if (!allowedTransitions[currentStatus]?.includes(newStatus)) {
        throw new Error("Cette transition de statut n'est pas autorisée.");
      }

      const items = await tx
        .select()
        .from(orderItems)
        .where(eq(orderItems.orderId, orderId));

      // ==========================================
      // CONFIRMATION : DÉDUCTION DU STOCK
      // ==========================================

      if (newStatus === "CONFIRMED") {
        if (order.stockDeducted) {
          throw new Error("Le stock a déjà été déduit pour cette commande.");
        }

        for (const item of items) {
          if (!item.productId || item.quantity <= 0) {
            throw new Error("Un article de la commande est invalide.");
          }

          if (item.variantId) {
            const [updatedVariant] = await tx
              .update(productVariants)
              .set({
                stock: sql`${productVariants.stock} - ${item.quantity}`,
              })
              .where(
                and(
                  eq(productVariants.id, item.variantId),
                  eq(productVariants.productId, item.productId),
                  gte(productVariants.stock, item.quantity)
                )
              )
              .returning({
                stock: productVariants.stock,
              });

            if (!updatedVariant) {
              throw new Error(
                `Stock insuffisant pour ${item.productName} (${item.variantSize ?? ""} ${item.variantColor ?? ""}).`
              );
            }

            const stockAfter = updatedVariant.stock;
            const stockBefore = stockAfter + item.quantity;

            await tx.insert(stockMovements).values({
              productId: item.productId,
              variantId: item.variantId,
              orderId,
              userId: admin.id,
              productName: item.productName,
              variantSize: item.variantSize,
              variantColor: item.variantColor,
              type: "SALE",
              quantityChange: -item.quantity,
              stockBefore,
              stockAfter,
              note: `Déduction automatique - Commande ${order.orderNumber}`,
            });
          } else {
            if (item.variantSize || item.variantColor) {
              throw new Error(
                `La variante de ${item.productName} n'existe plus.`
              );
            }

            const [updatedProduct] = await tx
              .update(products)
              .set({
                stock: sql`${products.stock} - ${item.quantity}`,
              })
              .where(
                and(
                  eq(products.id, item.productId),
                  gte(products.stock, item.quantity)
                )
              )
              .returning({
                stock: products.stock,
              });

            if (!updatedProduct) {
              throw new Error(
                `Stock insuffisant pour ${item.productName}.`
              );
            }

            const stockAfter = updatedProduct.stock;
            const stockBefore = stockAfter + item.quantity;

            await tx.insert(stockMovements).values({
              productId: item.productId,
              variantId: null,
              orderId,
              userId: admin.id,
              productName: item.productName,
              variantSize: null,
              variantColor: null,
              type: "SALE",
              quantityChange: -item.quantity,
              stockBefore,
              stockAfter,
              note: `Déduction automatique - Commande ${order.orderNumber}`,
            });
          }
        }

        await tx
          .update(orders)
          .set({
            status: "CONFIRMED",
            stockDeducted: true,
            updatedAt: new Date(),
          })
          .where(eq(orders.id, orderId));
      }

      // ==========================================
      // ANNULATION : RESTAURATION DU STOCK
      // ==========================================

      else if (newStatus === "CANCELLED") {
        if (order.stockDeducted) {
          for (const item of items) {
            if (!item.productId) {
              continue;
            }

            if (item.variantId) {
              const [updatedVariant] = await tx
                .update(productVariants)
                .set({
                  stock: sql`${productVariants.stock} + ${item.quantity}`,
                })
                .where(
                  and(
                    eq(productVariants.id, item.variantId),
                    eq(productVariants.productId, item.productId)
                  )
                )
                .returning({
                  stock: productVariants.stock,
                });

              if (!updatedVariant) {
                throw new Error(
                  `Impossible de restaurer le stock de ${item.productName}.`
                );
              }

              const stockAfter = updatedVariant.stock;
              const stockBefore = stockAfter - item.quantity;

              await tx.insert(stockMovements).values({
                productId: item.productId,
                variantId: item.variantId,
                orderId,
                userId: admin.id,
                productName: item.productName,
                variantSize: item.variantSize,
                variantColor: item.variantColor,
                type: "CANCELLATION",
                quantityChange: item.quantity,
                stockBefore,
                stockAfter,
                note: `Restauration automatique - Commande ${order.orderNumber}`,
              });
            } else if (!item.variantSize && !item.variantColor) {
              const [updatedProduct] = await tx
                .update(products)
                .set({
                  stock: sql`${products.stock} + ${item.quantity}`,
                })
                .where(eq(products.id, item.productId))
                .returning({
                  stock: products.stock,
                });

              if (!updatedProduct) {
                throw new Error(
                  `Impossible de restaurer le stock de ${item.productName}.`
                );
              }

              const stockAfter = updatedProduct.stock;
              const stockBefore = stockAfter - item.quantity;

              await tx.insert(stockMovements).values({
                productId: item.productId,
                variantId: null,
                orderId,
                userId: admin.id,
                productName: item.productName,
                variantSize: null,
                variantColor: null,
                type: "CANCELLATION",
                quantityChange: item.quantity,
                stockBefore,
                stockAfter,
                note: `Restauration automatique - Commande ${order.orderNumber}`,
              });
            } else {
              throw new Error(
                `Impossible de restaurer la variante de ${item.productName}.`
              );
            }
          }
        }

        await tx
          .update(orders)
          .set({
            status: "CANCELLED",
            stockDeducted: false,
            updatedAt: new Date(),
          })
          .where(eq(orders.id, orderId));
      }

      // ==========================================
      // EXPÉDITION ET LIVRAISON
      // ==========================================

      else {
        await tx
          .update(orders)
          .set({
            status: newStatus,
            updatedAt: new Date(),
          })
          .where(eq(orders.id, orderId));
      }
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "";

    if (message.startsWith("Stock insuffisant")) {
      feedback = "stock_insufficient";
    } else if (
      message.includes("variante") ||
      message.includes("n'existe plus")
    ) {
      feedback = "variant_unavailable";
    } else if (message.startsWith("Impossible de restaurer")) {
      feedback = "stock_restore_failed";
    } else if (message.includes("transition de statut")) {
      feedback = "invalid_transition";
    } else if (message.includes("Commande introuvable")) {
      feedback = "order_not_found";
    } else {
      console.error("Erreur de mise à jour de commande :", error);
      feedback = "unexpected";
    }
  }

  if (feedback) {
    redirect(`/admin/orders/${orderId}?feedback=${feedback}`);
  }

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/inventory");

  redirect(`/admin/orders/${orderId}?feedback=success`);
}
