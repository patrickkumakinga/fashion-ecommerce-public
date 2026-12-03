
"use server";

import { randomBytes } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import {
  products,
  productVariants,
  orders,
  orderItems,
  storeSettings,
} from "@/db/schema";

const checkoutSchema = z.object({
  customerName: z.string().trim().min(2).max(150),
  customerPhone: z.string().trim().min(8).max(30),
  deliveryAddress: z.string().trim().min(5).max(1000),
  city: z.string().trim().min(2).max(100),
  items: z.array(
    z.object({
      id: z.number().int().positive(),
      variantId: z.number().int().positive().nullable(),
      quantity: z.number().int().min(1).max(99),
    })
  ).min(1).max(50),
});

type CheckoutItem = {
  productId: number;
  variantId: number | null;
  variantSize: string | null;
  variantColor: string | null;
  productName: string;
  unitPrice: string;
  quantity: number;
  subtotal: string;
  subtotalCents: number;
};

export async function createOrder(formData: FormData) {
  const rawItems = formData.get("items");

  let parsedItems: unknown;

  try {
    parsedItems = JSON.parse(String(rawItems));
  } catch {
    return {
      success: false,
      message: "Le panier est invalide.",
    };
  }

  const validation = checkoutSchema.safeParse({
    customerName: formData.get("customerName"),
    customerPhone: formData.get("customerPhone"),
    deliveryAddress: formData.get("deliveryAddress"),
    city: formData.get("city"),
    items: parsedItems,
  });

  if (!validation.success) {
    return {
      success: false,
      message: "Veuillez vérifier les informations du formulaire.",
    };
  }

  const data = validation.data;

  // Autoriser plusieurs variantes d'un même produit,
  // mais refuser les doublons de la même combinaison.
  const cartKeys = data.items.map(
    (item) => `${item.id}:${item.variantId ?? "simple"}`
  );

  if (new Set(cartKeys).size !== cartKeys.length) {
    return {
      success: false,
      message: "Le panier contient des articles en double.",
    };
  }

  const productIds = [...new Set(data.items.map((item) => item.id))];

  // Récupérer les produits actifs.
  const databaseProducts = await db
    .select()
    .from(products)
    .where(
      and(
        inArray(products.id, productIds),
        eq(products.isActive, true)
      )
    );

  if (databaseProducts.length !== productIds.length) {
    return {
      success: false,
      message: "Un ou plusieurs produits ne sont plus disponibles.",
    };
  }

  const productMap = new Map(
    databaseProducts.map((product) => [product.id, product])
  );

  // Récupérer les variantes actives.
  const activeVariants = await db
    .select()
    .from(productVariants)
    .where(
      and(
        inArray(productVariants.productId, productIds),
        eq(productVariants.isActive, true)
      )
    );

  const variantMap = new Map(
    activeVariants.map((variant) => [variant.id, variant])
  );

  const variantsByProduct = new Map<
    number,
    typeof activeVariants
  >();

  for (const variant of activeVariants) {
    const current = variantsByProduct.get(variant.productId) ?? [];
    current.push(variant);
    variantsByProduct.set(variant.productId, current);
  }

  // Vérifier les articles et calculer les prix depuis PostgreSQL.
  const items: CheckoutItem[] = [];

  for (const item of data.items) {
    const product = productMap.get(item.id);

    if (!product) {
      return {
        success: false,
        message: "Un produit de votre panier n'est plus disponible.",
      };
    }

    const productHasVariants =
      (variantsByProduct.get(product.id)?.length ?? 0) > 0;

    let variant: (typeof activeVariants)[number] | null = null;

    if (productHasVariants) {
      if (item.variantId === null) {
        return {
          success: false,
          message: `Veuillez sélectionner une variante pour ${product.name}.`,
        };
      }

      variant = variantMap.get(item.variantId) ?? null;

      if (!variant || variant.productId !== product.id) {
        return {
          success: false,
          message: `La variante sélectionnée pour ${product.name} n'est plus disponible.`,
        };
      }

      if (variant.stock < item.quantity) {
        return {
          success: false,
          message: `Stock insuffisant pour ${product.name} (${variant.size ?? ""} ${variant.color ?? ""}). Stock disponible : ${variant.stock}.`,
        };
      }
    } else {
      if (item.variantId !== null) {
        return {
          success: false,
          message: `La variante envoyée pour ${product.name} est invalide.`,
        };
      }

      if (product.stock < item.quantity) {
        return {
          success: false,
          message: `Stock insuffisant pour ${product.name}. Stock disponible : ${product.stock}.`,
        };
      }
    }

    const unitPriceCents = Math.round(Number(product.price) * 100);
    const subtotalCents = unitPriceCents * item.quantity;

    items.push({
      productId: product.id,
      variantId: variant?.id ?? null,
      variantSize: variant?.size ?? null,
      variantColor: variant?.color ?? null,
      productName: product.name,
      unitPrice: (unitPriceCents / 100).toFixed(2),
      quantity: item.quantity,
      subtotal: (subtotalCents / 100).toFixed(2),
      subtotalCents,
    });
  }

  // Vérifier que tous les produits utilisent la même devise.
  const currencies = [
    ...new Set(databaseProducts.map((product) => product.currency)),
  ];

  if (currencies.length !== 1) {
    return {
      success: false,
      message: "Les produits doivent utiliser la même devise pour cette commande.",
    };
  }

  // Récupérer le numéro WhatsApp configuré.
  const [settings] = await db
    .select()
    .from(storeSettings)
    .where(eq(storeSettings.id, 1))
    .limit(1);

  if (!settings?.whatsappPhone) {
    return {
      success: false,
      message: "Le numéro WhatsApp de la boutique n'est pas encore configuré.",
    };
  }

  const currency = currencies[0];

  const totalCents = items.reduce(
    (total, item) => total + item.subtotalCents,
    0
  );

  const total = (totalCents / 100).toFixed(2);

  const orderNumber =
    `FS-${Date.now()}-${randomBytes(3).toString("hex").toUpperCase()}`;

  try {
    await db.transaction(async (tx) => {
      const [newOrder] = await tx
        .insert(orders)
        .values({
          orderNumber,
          customerName: data.customerName,
          customerPhone: data.customerPhone,
          deliveryAddress: data.deliveryAddress,
          city: data.city,
          total,
          currency,
          status: "PENDING",
        })
        .returning({ id: orders.id });

      await tx.insert(orderItems).values(
        items.map((item) => ({
          orderId: newOrder.id,
          productId: item.productId,
          variantId: item.variantId,
          variantSize: item.variantSize,
          variantColor: item.variantColor,
          productName: item.productName,
          unitPrice: item.unitPrice,
          quantity: item.quantity,
          subtotal: item.subtotal,
        }))
      );
    });
  } catch (error) {
    console.error("Erreur création commande :", error);

    return {
      success: false,
      message: "Impossible d'enregistrer la commande. Réessayez.",
    };
  }

  // Préparer le message WhatsApp.
  const productLines = items.map((item) => {
    const options = [
      item.variantSize ? `Taille : ${item.variantSize}` : null,
      item.variantColor ? `Couleur : ${item.variantColor}` : null,
    ].filter(Boolean);

    const optionText =
      options.length > 0 ? ` (${options.join(", ")})` : "";

    return `- ${item.productName}${optionText} x${item.quantity} : ${item.subtotal} ${currency}`;
  });

  const message = [
    "Bonjour, je viens de passer une commande sur Fashion by S!mpleCode.",
    "",
    `Commande : ${orderNumber}`,
    `Nom : ${data.customerName}`,
    `Téléphone : ${data.customerPhone}`,
    `Adresse : ${data.deliveryAddress}`,
    `Ville : ${data.city}`,
    "",
    "Produits :",
    ...productLines,
    "",
    `Total : ${total} ${currency}`,
  ].join("\n");

  const whatsappUrl =
    `https://wa.me/${settings.whatsappPhone}?text=${encodeURIComponent(message)}`;

  return {
    success: true,
    orderNumber,
    whatsappUrl,
  };
}
