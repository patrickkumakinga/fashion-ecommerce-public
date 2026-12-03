
"use client";

import { useActionState } from "react";
import { loginAction, type LoginState } from "./actions";

const initialState: LoginState = {};

export default function AdminLoginPage() {
  const [state, formAction, isPending] = useActionState(
    loginAction,
    initialState
  );

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-brand-paper px-5 py-12">
      {/* Décoration d'arrière-plan */}
      <div className="pointer-events-none absolute -left-32 -top-32 h-80 w-80 rounded-full bg-white/70 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-brand-burgundy/5 blur-3xl" />

      <div className="relative w-full max-w-[440px]">
        {/* En-tête */}
        <div className="mb-9 text-center">
          <p className="mb-4 text-xs font-medium uppercase tracking-[0.35em] text-brand-burgundy">
            Fashion Store
          </p>

          <h1 className="font-heading text-4xl font-medium tracking-tight text-brand-ink">
            Administration
          </h1>

          <p className="mt-3 text-sm text-brand-muted">
            L'élégance de votre boutique, sous contrôle.
          </p>
        </div>

        {/* Carte de connexion */}
        <div className="rounded-2xl border border-brand-border bg-white p-7 shadow-[0_20px_60px_rgba(0,0,0,0.06)] sm:p-10">
          <div className="mb-8">
            <h2 className="font-heading text-2xl text-brand-ink">
              Bienvenue
            </h2>

            <p className="mt-2 text-sm text-brand-muted">
              Connectez-vous à votre espace de gestion.
            </p>
          </div>

          <form action={formAction} className="space-y-6">
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-medium text-brand-ink"
              >
                Adresse email
              </label>

              <input
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                required
                placeholder="admin@example.com"
                className="w-full rounded-lg border border-brand-border bg-brand-soft px-4 py-3.5 text-sm text-brand-ink outline-none transition placeholder:text-gray-400 focus:border-brand-burgundy focus:ring-2 focus:ring-brand-burgundy/10"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-medium text-brand-ink"
              >
                Mot de passe
              </label>

              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                placeholder="Votre mot de passe"
                className="w-full rounded-lg border border-brand-border bg-brand-soft px-4 py-3.5 text-sm text-brand-ink outline-none transition placeholder:text-gray-400 focus:border-brand-burgundy focus:ring-2 focus:ring-brand-burgundy/10"
              />
            </div>

            {state.error && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                {state.error}
              </div>
            )}

            <button
              type="submit"
              disabled={isPending}
              className="w-full rounded-lg bg-brand-ink py-3.5 text-sm font-medium text-white transition hover:bg-brand-burgundy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-burgundy focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isPending ? "Connexion en cours..." : "Se connecter"}
            </button>
          </form>

          <div className="mt-8 border-t border-brand-border pt-6 text-center">
            <p className="text-xs text-brand-muted">
              Accès réservé à l'équipe d'administration.
            </p>
          </div>
        </div>

        {/* Pied de page */}
        <p className="mt-8 text-center text-xs tracking-wide text-brand-muted">
          Fashion Store <span className="mx-1">·</span> by S!mpleCode
        </p>
      </div>
    </main>
  );
}
