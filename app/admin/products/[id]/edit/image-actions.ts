
"use server";

import { db } from "@/db";
import { productImages } from "@/db/schema";
import { requireAdmin } from "@/lib/permissions";
import imagekit from "@/lib/imagekit";
import { and, asc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

// Types de retour
type ImageActionResult =
  | { error: string; success?: never }
  | { success: true; error?: never };

type DeleteImageResult =
  | {
      error: string;
      success?: never;
      primaryImageId?: never;
    }
  | {
      success: true;
      primaryImageId: number | null;
      error?: never;
    };

const imageSchema = z.object({
  productId: z.number().int().positive(),
  imageId: z.number().int().positive(),
});

// Définir une image comme principale
export async function setPrimaryProductImage(
  productId: number,
  imageId: number
): Promise<ImageActionResult> {
  await requireAdmin();

  const parsed = imageSchema.safeParse({ productId, imageId });

  if (!parsed.success) {
    return { error: "Identifiants invalides." };
  }

  const [image] = await db
    .select()
    .from(productImages)
    .where(
      and(
        eq(productImages.id, imageId),
        eq(productImages.productId, productId)
      )
    )
    .limit(1);

  if (!image) {
    return { error: "Image introuvable pour ce produit." };
  }

  await db.transaction(async (tx) => {
    // Retirer le statut principal de toutes les images
    await tx
      .update(productImages)
      .set({ isPrimary: false })
      .where(eq(productImages.productId, productId));

    // Définir la nouvelle image principale
    await tx
      .update(productImages)
      .set({ isPrimary: true })
      .where(
        and(
          eq(productImages.id, imageId),
          eq(productImages.productId, productId)
        )
      );
  });

  revalidatePath(`/admin/products/${productId}/edit`);
  revalidatePath("/admin/products");

  return { success: true };
}

// Supprimer une image
export async function deleteProductImage(
  productId: number,
  imageId: number
): Promise<DeleteImageResult> {
  await requireAdmin();

  const parsed = imageSchema.safeParse({ productId, imageId });

  if (!parsed.success) {
    return { error: "Identifiants invalides." };
  }

  const [image] = await db
    .select()
    .from(productImages)
    .where(
      and(
        eq(productImages.id, imageId),
        eq(productImages.productId, productId)
      )
    )
    .limit(1);

  if (!image) {
    return { error: "Image introuvable pour ce produit." };
  }

  if (!image.fileId) {
    return {
      error: "Identifiant ImageKit manquant pour cette image.",
    };
  }

  // Supprimer l'image sur ImageKit
  try {
    await imagekit.files.delete(image.fileId);
  } catch (error) {
    console.error("ImageKit deletion error:", error);

    return {
      error: "Impossible de supprimer l'image sur ImageKit.",
    };
  }

  let primaryImageId: number | null = null;

  await db.transaction(async (tx) => {
    // Supprimer l'image de PostgreSQL
    await tx
      .delete(productImages)
      .where(
        and(
          eq(productImages.id, imageId),
          eq(productImages.productId, productId)
        )
      );

    // Si l'image supprimée était principale,
    // choisir automatiquement une autre image
    if (image.isPrimary) {
      const [nextImage] = await tx
        .select()
        .from(productImages)
        .where(eq(productImages.productId, productId))
        .orderBy(
          asc(productImages.position),
          asc(productImages.id)
        )
        .limit(1);

      // Réinitialiser les statuts principaux
      await tx
        .update(productImages)
        .set({ isPrimary: false })
        .where(eq(productImages.productId, productId));

      if (nextImage) {
        await tx
          .update(productImages)
          .set({ isPrimary: true })
          .where(
            and(
              eq(productImages.id, nextImage.id),
              eq(productImages.productId, productId)
            )
          );

        primaryImageId = nextImage.id;
      }
    }
  });

  revalidatePath(`/admin/products/${productId}/edit`);
  revalidatePath("/admin/products");

  return {
    success: true,
    primaryImageId,
  };
}

// Réorganiser les images du produit
export async function reorderProductImages(
  productId: number,
  imageIds: number[]
): Promise<ImageActionResult> {
  await requireAdmin();

  const parsed = z.object({
    productId: z.number().int().positive(),
    imageIds: z.array(z.number().int().positive()).min(1).max(100),
  }).safeParse({ productId, imageIds });

  if (!parsed.success) {
    return { error: "Données de réorganisation invalides." };
  }

  // Vérifier que chaque image appartient bien au produit
  const existingImages = await db
    .select({ id: productImages.id })
    .from(productImages)
    .where(eq(productImages.productId, productId));

  const existingIds = existingImages.map((image) => image.id);

  if (
    existingIds.length !== imageIds.length ||
    new Set(imageIds).size !== imageIds.length ||
    !imageIds.every((id) => existingIds.includes(id))
  ) {
    return {
      error: "La liste des images ne correspond pas à ce produit.",
    };
  }

  // Enregistrer les nouvelles positions
  await db.transaction(async (tx) => {
    for (const [position, imageId] of imageIds.entries()) {
      await tx
        .update(productImages)
        .set({ position })
        .where(
          and(
            eq(productImages.id, imageId),
            eq(productImages.productId, productId)
          )
        );
    }
  });

  revalidatePath(`/admin/products/${productId}/edit`);
  revalidatePath("/admin/products");

  return { success: true };
}
