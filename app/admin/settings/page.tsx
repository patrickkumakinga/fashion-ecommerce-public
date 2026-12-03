import { Suspense } from "react";
import { connection } from "next/server";

import { db } from "@/db";
import { storeSettings } from "@/db/schema";
import { requireOwner } from "@/lib/permissions";
import StoreSettingsForm from "@/components/admin/store-settings-form";
import AdminSidebar from "@/components/admin/sidebar";

async function SettingsContent() {
  await connection();

  // Accès réservé au propriétaire
  const user = await requireOwner();

  const [settings] = await db
    .select()
    .from(storeSettings)
    .limit(1);

  return (
    <div className="flex min-h-screen bg-[#f5f3ef]">
      <AdminSidebar role={user.role} />

      <main className="min-w-0 flex-1 p-4 sm:p-8">
        <div className="mx-auto max-w-3xl">
          <div className="mb-8">
            <p className="text-sm text-gray-500">
              Fashion Store / Administration / Paramètres
            </p>

            <h1 className="mt-3 text-2xl font-bold">
              Paramètres de la boutique
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              Configurez les informations de contact de votre boutique.
            </p>
          </div>

          <section className="rounded-2xl border bg-white p-6 shadow-sm">
            <div className="mb-6 flex items-center gap-3">
              <div className="rounded-xl bg-green-100 p-3 text-green-700">
                <span className="text-2xl">✆</span>
              </div>

              <div>
                <h2 className="font-bold">
                  WhatsApp professionnel
                </h2>

                <p className="text-sm text-gray-500">
                  Numéro utilisé pour les confirmations de commande.
                </p>
              </div>
            </div>

            <StoreSettingsForm
              initialPhone={settings?.whatsappPhone ?? ""}
            />
          </section>
        </div>
      </main>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-gray-500">
          Chargement des paramètres...
        </div>
      }
    >
      <SettingsContent />
    </Suspense>
  );
}
