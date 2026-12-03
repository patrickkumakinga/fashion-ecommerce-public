
"use client";

import { useState, useTransition } from "react";
import { saveWhatsAppNumber } from "@/app/admin/settings/actions";

type Props = {
  initialPhone: string;
};

export default function StoreSettingsForm({
  initialPhone,
}: Props) {
  const [phone, setPhone] = useState(initialPhone);
  const [savedPhone, setSavedPhone] = useState(initialPhone);
  const [isEditing, setIsEditing] = useState(!initialPhone);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await saveWhatsAppNumber(formData);

      setSuccess(result.success);
      setMessage(result.message);

      if (result.success) {
        const newPhone = String(formData.get("whatsappPhone"))
          .replace(/[+\s()-]/g, "");

        setSavedPhone(newPhone);
        setPhone(newPhone);
        setIsEditing(false);
      }
    });
  }

  // AFFICHAGE DU NUMERO ENREGISTRE
  if (savedPhone && !isEditing) {
    return (
      <div className="rounded-xl border border-gray-200 p-5">

        <p className="text-sm text-gray-500">
          Numéro WhatsApp actuellement enregistré
        </p>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-4">

          <div>
            <p className="text-xl font-bold tracking-wide">
              +{savedPhone}
            </p>

            <p className="mt-1 text-xs text-green-600">
              ✓ Numéro actif
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setPhone(savedPhone);
              setMessage("");
              setIsEditing(true);
            }}
            className="rounded-xl border border-gray-300 px-5 py-2.5 text-sm font-semibold transition hover:border-rose-500 hover:text-rose-600"
          >
            Modifier
          </button>

        </div>
      </div>
    );
  }

  // FORMULAIRE D'AJOUT OU DE MODIFICATION
  return (
    <form action={handleSubmit} className="space-y-6">

      <div>
        <label
          htmlFor="whatsappPhone"
          className="mb-2 block text-sm font-semibold"
        >
          {savedPhone
            ? "Modifier le numéro WhatsApp"
            : "Numéro WhatsApp de la boutique"}
        </label>

        <input
          id="whatsappPhone"
          name="whatsappPhone"
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="243XXXXXXXXX"
          required
          className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-rose-500"
        />

        <p className="mt-2 text-xs text-gray-500">
          Format international, chiffres uniquement.
          Exemple : 243XXXXXXXXX.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">

        <button
          type="submit"
          disabled={isPending}
          className="rounded-xl bg-black px-6 py-3 font-semibold text-white transition hover:bg-rose-600 disabled:opacity-50"
        >
          {isPending
            ? "Enregistrement..."
            : savedPhone
              ? "Enregistrer les modifications"
              : "Enregistrer le numéro"}
        </button>

        {savedPhone && (
          <button
            type="button"
            onClick={() => {
              setPhone(savedPhone);
              setMessage("");
              setIsEditing(false);
            }}
            className="rounded-xl border px-6 py-3 font-semibold transition hover:bg-gray-100"
          >
            Annuler
          </button>
        )}

      </div>

      {message && (
        <p
          role="status"
          className={`text-sm font-medium ${
            success ? "text-green-600" : "text-red-600"
          }`}
        >
          {message}
        </p>
      )}

    </form>
  );
}
