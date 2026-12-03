
"use server";

import { hash } from "bcryptjs";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { db } from "@/db";
import { users } from "@/db/schema";
import { requireOwner } from "@/lib/permissions";

export type AdminState = {
  success?: string;
  error?: string;
};

const adminSchema = z.object({
  name: z.string().trim().min(2).max(150),
  email: z.string().trim().email().max(255),
  password: z.string().min(12).max(128),
});

const adminUpdateSchema = z.object({
  adminId: z.coerce.number().int().positive(),
  name: z.string().trim().min(2).max(150),
  email: z.string().trim().email().max(255),
});

const passwordSchema = z.object({
  adminId: z.coerce.number().int().positive(),
  password: z.string().min(12).max(128),
});

function refreshAdminPages() {
  revalidatePath("/admin/settings/users");
  revalidatePath("/admin/dashboard");
}

async function getAdmin(adminId: number) {
  const [admin] = await db
    .select()
    .from(users)
    .where(eq(users.id, adminId))
    .limit(1);

  if (!admin || admin.role !== "ADMIN") {
    throw new Error("Administrateur introuvable ou opération interdite.");
  }

  return admin;
}

// CRÉER UN ADMINISTRATEUR
export async function createAdminAction(
  _prevState: AdminState,
  formData: FormData
): Promise<AdminState> {
  await requireOwner();

  const parsed = adminSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: "Vérifiez les informations. Le mot de passe doit contenir au moins 12 caractères." };
  }

  const email = parsed.data.email.toLowerCase();

  try {
    const [existingUser] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existingUser) {
      return { error: "Cette adresse e-mail est déjà utilisée." };
    }

    const passwordHash = await hash(parsed.data.password, 12);

    await db.insert(users).values({
      name: parsed.data.name,
      email,
      passwordHash,
      role: "ADMIN",
      isActive: true,
    });

    refreshAdminPages();

    return { success: "Administrateur créé avec succès." };
  } catch (error) {
    console.error("Create admin error:", error);
    return { error: "Impossible de créer le compte administrateur." };
  }
}

// MODIFIER LE NOM ET L'EMAIL
export async function updateAdminAction(
  _prevState: AdminState,
  formData: FormData
): Promise<AdminState> {
  await requireOwner();

  const parsed = adminUpdateSchema.safeParse({
    adminId: formData.get("adminId"),
    name: formData.get("name"),
    email: formData.get("email"),
  });

  if (!parsed.success) {
    return { error: "Informations invalides." };
  }

  try {
    const admin = await getAdmin(parsed.data.adminId);
    const email = parsed.data.email.toLowerCase();

    const [existingUser] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existingUser && existingUser.id !== admin.id) {
      return { error: "Cette adresse e-mail est déjà utilisée." };
    }

    await db
      .update(users)
      .set({
        name: parsed.data.name,
        email,
        updatedAt: new Date(),
      })
      .where(eq(users.id, admin.id));

    refreshAdminPages();

    return { success: "Informations mises à jour avec succès." };
  } catch (error) {
    console.error("Update admin error:", error);
    return { error: "Impossible de modifier cet administrateur." };
  }
}

// RÉINITIALISER LE MOT DE PASSE
export async function resetAdminPasswordAction(
  _prevState: AdminState,
  formData: FormData
): Promise<AdminState> {
  await requireOwner();

  const parsed = passwordSchema.safeParse({
    adminId: formData.get("adminId"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      error: "Le mot de passe doit contenir entre 12 et 128 caractères.",
    };
  }

  try {
    const admin = await getAdmin(parsed.data.adminId);
    const passwordHash = await hash(parsed.data.password, 12);

    await db
      .update(users)
      .set({
        passwordHash,
        updatedAt: new Date(),
      })
      .where(eq(users.id, admin.id));

    refreshAdminPages();

    return { success: "Mot de passe réinitialisé avec succès." };
  } catch (error) {
    console.error("Reset password error:", error);
    return { error: "Impossible de réinitialiser le mot de passe." };
  }
}

// ACTIVER / DÉSACTIVER
export async function toggleAdminAction(formData: FormData) {
  const owner = await requireOwner();

  const adminId = Number(formData.get("adminId"));
  const activeValue = formData.get("isActive");

  if (
    !Number.isSafeInteger(adminId) ||
    adminId <= 0 ||
    (activeValue !== "true" && activeValue !== "false")
  ) {
    throw new Error("Informations invalides.");
  }

  const admin = await getAdmin(adminId);

  if (admin.id === owner.id) {
    throw new Error("Opération interdite.");
  }

  await db
    .update(users)
    .set({
      isActive: activeValue === "true",
      updatedAt: new Date(),
    })
    .where(eq(users.id, admin.id));

  refreshAdminPages();
}

// SUPPRIMER UN ADMINISTRATEUR
export async function deleteAdminAction(formData: FormData) {
  const owner = await requireOwner();

  const adminId = Number(formData.get("adminId"));

  if (!Number.isSafeInteger(adminId) || adminId <= 0) {
    throw new Error("Identifiant invalide.");
  }

  const admin = await getAdmin(adminId);

  if (admin.id === owner.id) {
    throw new Error("Vous ne pouvez pas supprimer ce compte.");
  }

  await db.delete(users).where(eq(users.id, admin.id));

  refreshAdminPages();
}
