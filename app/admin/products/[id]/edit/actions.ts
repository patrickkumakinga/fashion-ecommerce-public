"use server";

import { z } from "zod";
import { eq, and, ne } from "drizzle-orm";
import { redirect } from "next/navigation";

import { db } from "@/db";
import {
  products,
  categories,
  productImages,
  productVariants,
} from "@/db/schema";
import { requireAdmin } from "@/lib/permissions";

const imageSchema = z.object({
  url: z.string().url(),
  fileId: z.string().min(1),
  name: z.string().min(1),
});

const variantSchema = z.object({
  id: z.number().int().positive().nullable(),
  size: z.string().nullable(),
  color: z.string().nullable(),
  stock: z.number().int().min(0),
  isActive: z.boolean(),
});

const productSchema = z.object({
  id: z.coerce.number().int().positive(),
  name: z.string().trim().min(2, "Le nom doit contenir au moins 2 caractères."),
  description: z.string().trim().optional(),
  price: z.coerce.number().positive("Le prix doit être supérieur à zéro."),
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
  variants: z.array(variantSchema).max(200),
  newImages: z.array(imageSchema).max(10, "Maximum 10 nouvelles images."),
});

function combinationKey(size: string | null, color: string | null) {
  return `${(size ?? "").trim().toLowerCase()}::${(color ?? "")
    .trim()
    .toLowerCase()}`;
}

export async function updateProductAction(
  previousState: { error: string },
  formData: FormData
) {
  await requireAdmin();

  let newImages: unknown = [];
  let variants: unknown = [];

  const rawImages = formData.get("newImages");
  const rawVariants = formData.get("variants");

  if (typeof rawImages === "string" && rawImages.trim()) {
    try {
      newImages = JSON.parse(rawImages);
    } catch {
      return { error: "Les données des nouvelles images sont invalides." };
    }
  }

  if (typeof rawVariants === "string" && rawVariants.trim()) {
    try {
      variants = JSON.parse(rawVariants);
    } catch {
      return { error: "Les données des variantes sont invalides." };
    }
  }

  const parsed = productSchema.safeParse({
    id: formData.get("id"),
    name: formData.get("name"),
    description: formData.get("description"),
    price: formData.get("price"),
    compareAtPrice: formData.get("compareAtPrice"),
    currency: formData.get("currency"),
    categoryId: formData.get("categoryId"),
    isActive: formData.get("isActive"),
    hasVariants: formData.get("hasVariants") ?? "false",
    stock: formData.get("stock") ?? "0",
    variants,
    newImages,
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Données invalides.",
    };
  }

  const data = parsed.data;
  const useVariants = data.hasVariants === "true";

  // Vérifier les doublons parmi les nouvelles images.
  const fileIds = data.newImages.map((image) => image.fileId);

  if (new Set(fileIds).size !== fileIds.length) {
    return { error: "Une même image a été ajoutée plusieurs fois." };
  }

  // Vérifier les doublons parmi les combinaisons actives.
  if (useVariants) {
    const activeVariants = data.variants.filter(
      (variant) => variant.isActive
    );

    if (activeVariants.length === 0) {
      return {
        error: "Ajoute au moins une variante active pour ce produit.",
      };
    }

    const keys = activeVariants.map((variant) =>
      combinationKey(variant.size, variant.color)
    );

    if (new Set(keys).size !== keys.length) {
      return {
        error: "Deux variantes actives possèdent la même combinaison.",
      };
    }

    const invalidVariant = activeVariants.some(
      (variant) => !variant.size?.trim() && !variant.color?.trim()
    );

    if (invalidVariant) {
      return {
        error: "Chaque variante doit avoir une taille ou une couleur.",
      };
    }
  }

  // Vérifier que les identifiants de variantes ne sont pas répétés.
  const variantIds = data.variants
    .map((variant) => variant.id)
    .filter((id): id is number => id !== null);

  if (new Set(variantIds).size !== variantIds.length) {
    return { error: "Une variante est présente plusieurs fois." };
  }

  // Vérifier l'existence du produit.
  const [existingProduct] = await db
    .select({ id: products.id })
    .from(products)
    .where(eq(products.id, data.id))
    .limit(1);

  if (!existingProduct) {
    return { error: "Ce produit n'existe pas." };
  }

  // Vérifier la catégorie.
  if (data.categoryId) {
    const [category] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.id, data.categoryId))
      .limit(1);

    if (!category) {
      return { error: "La catégorie sélectionnée n'existe pas." };
    }
  }

  // Vérifier le prix promotionnel.
  if (
    data.compareAtPrice &&
    data.compareAtPrice >= data.price
  ) {
    return {
      error: "Le prix promotionnel doit être inférieur au prix de vente.",
    };
  }

  // Générer le slug.
  const slugBase = data.name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  const slug = `${slugBase}-${data.id}`;

  // Vérifier les doublons de slug.
  const [duplicateSlug] = await db
    .select({ id: products.id })
    .from(products)
    .where(
      and(
        eq(products.slug, slug),
        ne(products.id, data.id)
      )
    )
    .limit(1);

  if (duplicateSlug) {
    return { error: "Ce nom génère un identifiant déjà utilisé." };
  }

  // Mise à jour du produit, des variantes et des images.
  await db.transaction(async (tx) => {
    const existingVariants = await tx
      .select({
        id: productVariants.id,
      })
      .from(productVariants)
      .where(eq(productVariants.productId, data.id));

    const existingVariantIds = new Set(
      existingVariants.map((variant) => variant.id)
    );

    // Refuser toute tentative de modifier une variante d'un autre produit.
    for (const variant of data.variants) {
      if (variant.id !== null && !existingVariantIds.has(variant.id)) {
        throw new Error("Une variante ne correspond pas à ce produit.");
      }
    }

    await tx
      .update(products)
      .set({
        name: data.name,
        slug,
        description: data.description || null,
        price: String(data.compareAtPrice || data.price),
        compareAtPrice: data.compareAtPrice
          ? String(data.price)
          : null,
        currency: data.currency,
        categoryId: data.categoryId || null,
        isActive: data.isActive === "true",
        stock: useVariants ? 0 : data.stock,
        updatedAt: new Date(),
      })
      .where(eq(products.id, data.id));

    if (useVariants) {
      const submittedIds = new Set(
        data.variants
          .map((variant) => variant.id)
          .filter((id): id is number => id !== null)
      );

      // Désactiver les anciennes variantes absentes du formulaire.
      for (const existingVariant of existingVariants) {
        if (!submittedIds.has(existingVariant.id)) {
          await tx
            .update(productVariants)
            .set({ isActive: false })
            .where(eq(productVariants.id, existingVariant.id));
        }
      }

      // Mettre à jour les variantes existantes ou créer les nouvelles.
      for (const variant of data.variants) {
        const size = variant.size?.trim() || null;
        const color = variant.color?.trim() || null;

        if (variant.id !== null) {
          await tx
            .update(productVariants)
            .set({
              size,
              color,
              stock: variant.stock,
              isActive: variant.isActive,
            })
            .where(
              and(
                eq(productVariants.id, variant.id),
                eq(productVariants.productId, data.id)
              )
            );
        } else {
          await tx.insert(productVariants).values({
            productId: data.id,
            size,
            color,
            stock: variant.stock,
            isActive: variant.isActive,
            sku: null,
          });
        }
      }
    } else {
      // Le produit repasse en mode simple : ses variantes sont désactivées,
      // mais elles restent en base pour préserver les anciennes commandes.
      await tx
        .update(productVariants)
        .set({ isActive: false })
        .where(eq(productVariants.productId, data.id));
    }

    const existingImages = await tx
      .select({
        id: productImages.id,
        isPrimary: productImages.isPrimary,
      })
      .from(productImages)
      .where(eq(productImages.productId, data.id));

    const hasPrimaryImage = existingImages.some(
      (image) => image.isPrimary
    );

    if (existingImages.length > 0 && !hasPrimaryImage) {
      await tx
        .update(productImages)
        .set({ isPrimary: true })
        .where(eq(productImages.id, existingImages[0].id));
    }

    if (data.newImages.length > 0) {
      const makeFirstNewImagePrimary = existingImages.length === 0;

      await tx.insert(productImages).values(
        data.newImages.map((image, index) => ({
          productId: data.id,
          imageUrl: image.url,
          fileId: image.fileId,
          altText: image.name,
          isPrimary: makeFirstNewImagePrimary && index === 0,
          position: existingImages.length + index,
        }))
      );
    }
  });

  redirect("/admin/products");
}