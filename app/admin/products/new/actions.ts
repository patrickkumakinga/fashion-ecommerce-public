
"use server";

import { z } from "zod";
import { db } from "@/db";

import {
  products,
  categories,
  productImages,
  productVariants,
} from "@/db/schema";

import { requireAdmin } from "@/lib/permissions";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";

const imageSchema = z.object({
  url: z.string().url(),
  fileId: z.string().min(1),
  name: z.string().min(1),
});

const variantSchema = z.object({
  size: z.string().nullable(),
  color: z.string().nullable(),
  stock: z.number().int().min(0),
});

const productSchema = z.object({
  name: z.string().trim().min(2, "Le nom doit contenir au moins 2 caractères."),
  description: z.string().trim().optional(),

  price: z.coerce.number().positive(
    "Le prix doit être supérieur à zéro."
  ),

  compareAtPrice: z.union([
    z.coerce.number().positive(),
    z.literal(""),
  ]).optional(),

  currency: z.enum(["CDF", "USD"]),

  categoryId: z.union([
    z.coerce.number().int().positive(),
    z.literal(""),
  ]).optional(),

  isActive: z.enum(["true", "false"]),

  hasVariants: z.enum(["true", "false"]),

  stock: z.coerce.number().int().min(0).default(0),

  variants: z.array(variantSchema).max(
    200,
    "Maximum 200 variantes par produit."
  ),

  images: z.array(imageSchema).max(
    10,
    "Maximum 10 images par produit."
  ),
});

export async function createProductAction(
  previousState: { error: string },
  formData: FormData
) {
  await requireAdmin();

  let images: unknown = [];
  let variants: unknown = [];

  // Images
  const rawImages = formData.get("images");

  if (typeof rawImages === "string" && rawImages.trim()) {
    try {
      images = JSON.parse(rawImages);
    } catch {
      return {
        error: "Les données des images sont invalides.",
      };
    }
  }

  // Variantes
  const rawVariants = formData.get("variants");

  if (typeof rawVariants === "string" && rawVariants.trim()) {
    try {
      variants = JSON.parse(rawVariants);
    } catch {
      return {
        error: "Les données des variantes sont invalides.",
      };
    }
  }

  const parsed = productSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description"),
    price: formData.get("price"),
    compareAtPrice: formData.get("compareAtPrice"),
    currency: formData.get("currency"),
    categoryId: formData.get("categoryId"),
    isActive: formData.get("isActive"),
    hasVariants: formData.get("hasVariants"),
    stock: formData.get("stock") || 0,
    variants,
    images,
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ??
        "Données invalides.",
    };
  }

  const data = parsed.data;

  // Vérifier les variantes
  if (data.hasVariants === "true") {
    if (data.variants.length === 0) {
      return {
        error: "Générez au moins une variante.",
      };
    }

    const keys = data.variants.map(
      (variant) =>
        `${variant.size ?? ""}|${variant.color ?? ""}`
          .toLocaleLowerCase()
    );

    if (new Set(keys).size !== keys.length) {
      return {
        error: "Les combinaisons de variantes doivent être uniques.",
      };
    }

    const invalidVariant = data.variants.some(
      (variant) =>
        !variant.size?.trim() && !variant.color?.trim()
    );

    if (invalidVariant) {
      return {
        error: "Chaque variante doit avoir une taille ou une couleur.",
      };
    }
  }

  // Vérifier la catégorie
  if (data.categoryId) {
    const [category] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.id, data.categoryId))
      .limit(1);

    if (!category) {
      return {
        error: "La catégorie sélectionnée n'existe pas.",
      };
    }
  }

  // Vérifier le prix promotionnel
  if (
    data.compareAtPrice &&
    data.compareAtPrice >= data.price
  ) {
    return {
      error: "Le prix promotionnel doit être inférieur au prix de vente.",
    };
  }

  // Générer le slug
  const slugBase = data.name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  await db.transaction(async (tx) => {
    const [newProduct] = await tx
      .insert(products)
      .values({
        name: data.name,
        slug: `${slugBase}-${Date.now()}`,
        description: data.description || null,

        price: String(
          data.compareAtPrice || data.price
        ),

        compareAtPrice: data.compareAtPrice
          ? String(data.price)
          : null,

        currency: data.currency,
        categoryId: data.categoryId || null,
        isActive: data.isActive === "true",

        stock:
          data.hasVariants === "true"
            ? 0
            : data.stock,
      })
      .returning({ id: products.id });

    // Enregistrer les variantes
    if (
      data.hasVariants === "true" &&
      data.variants.length > 0
    ) {
      await tx.insert(productVariants).values(
        data.variants.map((variant, index) => ({
          productId: newProduct.id,
          size: variant.size,
          color: variant.color,
          stock: variant.stock,
          sku: `FS-${newProduct.id}-${index + 1}`,
        }))
      );
    }

    // Enregistrer les images
    if (data.images.length > 0) {
      await tx.insert(productImages).values(
        data.images.map((image, index) => ({
          productId: newProduct.id,
          imageUrl: image.url,
          fileId: image.fileId,
          altText: image.name,
          isPrimary: index === 0,
          position: index,
        }))
      );
    }
  });

  redirect("/admin/products");
}
