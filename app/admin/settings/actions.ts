
"use server";

import { db } from "@/db";
import { storeSettings } from "@/db/schema";
import { requireOwner } from "@/lib/permissions";
import { revalidatePath } from "next/cache";

export async function saveWhatsAppNumber(formData: FormData) {
  await requireOwner();

  const rawPhone = String(
    formData.get("whatsappPhone") ?? ""
  );

  // Nettoyer le numéro
  const phone = rawPhone.replace(/[+\s()-]/g, "");

  // Vérifier le format international
  if (!/^[1-9]\d{7,14}$/.test(phone)) {
    return {
      success: false,
      message: "Numéro invalide. Utilisez le format international, chiffres uniquement.",
    };
  }

  await db
    .insert(storeSettings)
    .values({
      id: 1,
      whatsappPhone: phone,
    })
    .onConflictDoUpdate({
      target: storeSettings.id,
      set: {
        whatsappPhone: phone,
        updatedAt: new Date(),
      },
    });

  revalidatePath("/admin/settings");

  return {
    success: true,
    message: "Numéro WhatsApp enregistré avec succès.",
  };
}
