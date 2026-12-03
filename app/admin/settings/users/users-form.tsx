
"use client";

import { useActionState } from "react";
import {
  createAdminAction,
  updateAdminAction,
  resetAdminPasswordAction,
  toggleAdminAction,
  deleteAdminAction,
  type AdminState,
} from "./actions";

const initialState: AdminState = {};

type Admin = {
  id: number;
  name: string;
  email: string;
  isActive: boolean;
};

function AdminCard({ admin }: { admin: Admin }) {
  const [editState, editAction, editPending] = useActionState(
    updateAdminAction,
    initialState
  );

  const [passwordState, passwordAction, passwordPending] =
    useActionState(resetAdminPasswordAction, initialState);

  return (
    <article className="rounded-xl border bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold text-lg">{admin.name}</h3>
          <p className="mt-1 text-sm text-gray-500">{admin.email}</p>
        </div>

        <span
          className={`rounded-full px-3 py-1 text-xs font-medium ${
            admin.isActive
              ? "bg-green-100 text-green-700"
              : "bg-red-100 text-red-700"
          }`}
        >
          {admin.isActive ? "Actif" : "Désactivé"}
        </span>
      </div>

      <div className="mt-6 border-t pt-5">
        <h4 className="mb-4 font-semibold">Modifier les informations</h4>

        <form action={editAction} className="space-y-3">
          <input type="hidden" name="adminId" value={admin.id} />

          <input
            name="name"
            type="text"
            defaultValue={admin.name}
            placeholder="Nom complet"
            required
            minLength={2}
            maxLength={150}
            className="w-full rounded-lg border p-3"
          />

          <input
            name="email"
            type="email"
            defaultValue={admin.email}
            placeholder="Adresse e-mail"
            required
            className="w-full rounded-lg border p-3"
          />

          {editState.error && (
            <p className="text-sm text-red-600">{editState.error}</p>
          )}

          {editState.success && (
            <p className="text-sm text-green-600">{editState.success}</p>
          )}

          <button
            type="submit"
            disabled={editPending}
            className="rounded-lg bg-black px-4 py-2 text-sm text-white disabled:opacity-50"
          >
            {editPending ? "Modification..." : "Enregistrer les modifications"}
          </button>
        </form>
      </div>

      <div className="mt-6 border-t pt-5">
        <h4 className="mb-4 font-semibold">Réinitialiser le mot de passe</h4>

        <form action={passwordAction} className="space-y-3">
          <input type="hidden" name="adminId" value={admin.id} />

          <input
            name="password"
            type="password"
            placeholder="Nouveau mot de passe (12 caractères minimum)"
            required
            minLength={12}
            maxLength={128}
            className="w-full rounded-lg border p-3"
          />

          {passwordState.error && (
            <p className="text-sm text-red-600">{passwordState.error}</p>
          )}

          {passwordState.success && (
            <p className="text-sm text-green-600">{passwordState.success}</p>
          )}

          <button
            type="submit"
            disabled={passwordPending}
            className="rounded-lg border border-black px-4 py-2 text-sm disabled:opacity-50"
          >
            {passwordPending ? "Réinitialisation..." : "Changer le mot de passe"}
          </button>
        </form>
      </div>

      <div className="mt-6 flex flex-wrap gap-3 border-t pt-5">
        <form action={toggleAdminAction}>
          <input type="hidden" name="adminId" value={admin.id} />
          <input
            type="hidden"
            name="isActive"
            value={String(!admin.isActive)}
          />

          <button
            type="submit"
            className="rounded-lg bg-gray-800 px-4 py-2 text-sm text-white"
          >
            {admin.isActive ? "Désactiver le compte" : "Réactiver le compte"}
          </button>
        </form>

        <form
          action={deleteAdminAction}
          onSubmit={(event) => {
            if (
              !window.confirm(
                `Voulez-vous vraiment supprimer le compte de ${admin.name} ?`
              )
            ) {
              event.preventDefault();
            }
          }}
        >
          <input type="hidden" name="adminId" value={admin.id} />

          <button
            type="submit"
            className="rounded-lg border border-red-600 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
          >
            Supprimer
          </button>
        </form>
      </div>
    </article>
  );
}

export default function UsersForm({ admins }: { admins: Admin[] }) {
  const [state, formAction, isPending] = useActionState(
    createAdminAction,
    initialState
  );

  return (
    <main className="min-h-screen bg-[#f5f3ef] p-4 sm:p-8">
      <div className="mx-auto max-w-4xl">
        <p className="text-sm text-gray-500">
          Administration / Gestion des utilisateurs
        </p>

        <h1 className="mt-4 text-3xl font-semibold">
          Gestion des administrateurs
        </h1>

        <section className="mt-8 rounded-xl border bg-white p-5 sm:p-6">
          <h2 className="mb-5 text-lg font-semibold">
            Ajouter un administrateur
          </h2>

          <form action={formAction} className="space-y-4">
            <input
              name="name"
              type="text"
              placeholder="Nom complet"
              required
              minLength={2}
              maxLength={150}
              className="w-full rounded-lg border p-3"
            />

            <input
              name="email"
              type="email"
              placeholder="Adresse e-mail"
              required
              className="w-full rounded-lg border p-3"
            />

            <input
              name="password"
              type="password"
              placeholder="Mot de passe (12 caractères minimum)"
              required
              minLength={12}
              maxLength={128}
              className="w-full rounded-lg border p-3"
            />

            {state.error && (
              <p className="text-sm text-red-600">{state.error}</p>
            )}

            {state.success && (
              <p className="text-sm text-green-600">{state.success}</p>
            )}

            <button
              type="submit"
              disabled={isPending}
              className="rounded-lg bg-black px-5 py-3 text-sm text-white disabled:opacity-50"
            >
              {isPending ? "Création..." : "Créer l'administrateur"}
            </button>
          </form>
        </section>

        <section className="mt-8 space-y-4">
          <h2 className="text-lg font-semibold">
            Administrateurs existants ({admins.length})
          </h2>

          {admins.length === 0 ? (
            <p className="rounded-xl border bg-white p-6 text-gray-500">
              Aucun administrateur secondaire enregistré.
            </p>
          ) : (
            admins.map((admin) => (
              <AdminCard key={admin.id} admin={admin} />
            ))
          )}
        </section>
      </div>
    </main>
  );
}
