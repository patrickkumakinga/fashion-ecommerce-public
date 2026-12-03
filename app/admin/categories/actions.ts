
"use server";

import { z } from "zod";
import { and, eq, ne } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { db } from "@/db";
import { categories } from "@/db/schema";
import { requireAdmin } from "@/lib/permissions";

type CategoryActionState = {
  error: string;
};

const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Le nom doit contenir au moins 2 caractères.")
    .max(100, "Le nom ne peut pas dépasser 100 caractères."),

  description: z
    .string()
    .trim()
    .max(2000, "La description est trop longue.")
    .optional(),
});

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "categorie";
}

// CRÉER UNE CATÉGORIE
export async function createCategoryAction(
  previousState: CategoryActionState,
  formData: FormData
): Promise<CategoryActionState> {
  await requireAdmin();

  const parsed = categorySchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Données invalides.",
    };
  }

  const slug = generateSlug(parsed.data.name);

  const [existingCategory] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(eq(categories.slug, slug))
    .limit(1);

  if (existingCategory) {
    return {
      error: "Une catégorie avec ce nom existe déjà.",
    };
  }

  try {
    await db.insert(categories).values({
      name: parsed.data.name,
      slug,
      description: parsed.data.description || null,
    });
  } catch {
    return {
      error: "Impossible de créer cette catégorie. Vérifiez son nom.",
    };
  }

  revalidatePath("/admin/categories");
  revalidatePath("/admin/products");

  redirect("/admin/categories");
}

// MODIFIER UNE CATÉGORIE
export async function updateCategoryAction(
  previousState: CategoryActionState,
  formData: FormData
): Promise<CategoryActionState> {
  await requireAdmin();

  const id = Number(formData.get("categoryId"));

  if (!Number.isSafeInteger(id) || id <= 0) {
    return { error: "Identifiant de catégorie invalide." };
  }

  const parsed = categorySchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Données invalides.",
    };
  }

  const [category] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(eq(categories.id, id))
    .limit(1);

  if (!category) {
    return { error: "Cette catégorie n'existe pas." };
  }

  const slug = generateSlug(parsed.data.name);

  const [existingCategory] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(
      and(
        eq(categories.slug, slug),
        ne(categories.id, id)
      )
    )
    .limit(1);

  if (existingCategory) {
    return {
      error: "Une autre catégorie utilise déjà ce nom.",
    };
  }

  try {
    await db
      .update(categories)
      .set({
        name: parsed.data.name,
        slug,
        description: parsed.data.description || null,
      })
      .where(eq(categories.id, id));
  } catch {
    return {
      error: "Impossible de modifier cette catégorie.",
    };
  }

  revalidatePath("/admin/categories");
  revalidatePath(`/admin/categories/${id}/edit`);
  revalidatePath("/admin/products");

  redirect("/admin/categories");
}

// SUPPRIMER UNE CATÉGORIE
export async function deleteCategoryAction(
  formData: FormData
): Promise<void> {
  await requireAdmin();

  const id = Number(formData.get("categoryId"));

  if (!Number.isSafeInteger(id) || id <= 0) {
    redirect("/admin/categories");
  }

  await db
    .delete(categories)
    .where(eq(categories.id, id));

  revalidatePath("/admin/categories");
  revalidatePath("/admin/products");

  redirect("/admin/categories");
}
