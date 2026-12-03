
"use client";

import Link from "next/link";
import { useActionState } from "react";
import { updateCategoryAction } from "./actions";

type Props = {
  category: {
    id: number;
    name: string;
    description: string | null;
  };
};

const initialState = {
  error: "",
};

export default function EditCategoryForm({ category }: Props) {
  const [state, formAction, isPending] = useActionState(
    updateCategoryAction,
    initialState
  );

  return (
    <main className="max-w-2xl p-4 sm:p-8">
      <Link
        href="/admin/categories"
        className="mb-6 inline-flex text-sm text-gray-600 hover:text-black"
      >
        ← Retour aux catégories
      </Link>

      <h1 className="mb-2 text-2xl font-semibold">
        Modifier une catégorie
      </h1>

      <p className="mb-8 text-sm text-gray-500">
        Modifiez les informations de cette catégorie.
      </p>

      <form
        action={formAction}
        className="space-y-6 rounded-xl border bg-white p-6 shadow-sm"
      >
        <input
          type="hidden"
          name="categoryId"
          value={category.id}
        />

        <div>
          <label
            htmlFor="name"
            className="mb-2 block text-sm font-medium"
          >
            Nom de la catégorie *
          </label>

          <input
            id="name"
            name="name"
            type="text"
            required
            minLength={2}
            maxLength={100}
            defaultValue={category.name}
            className="w-full rounded-lg border p-3 outline-none focus:border-black"
          />
        </div>

        <div>
          <label
            htmlFor="description"
            className="mb-2 block text-sm font-medium"
          >
            Description
          </label>

          <textarea
            id="description"
            name="description"
            rows={4}
            maxLength={2000}
            defaultValue={category.description ?? ""}
            className="w-full rounded-lg border p-3 outline-none focus:border-black"
          />
        </div>

        {state?.error && (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {state.error}
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={isPending}
            className="rounded-lg bg-black px-6 py-3 text-sm font-semibold text-white hover:bg-gray-800 disabled:opacity-50"
          >
            {isPending ? "Modification..." : "Enregistrer les modifications"}
          </button>

          <Link
            href="/admin/categories"
            className="rounded-lg border px-6 py-3 text-sm font-semibold hover:bg-gray-50"
          >
            Annuler
          </Link>
        </div>
      </form>
    </main>
  );
}
