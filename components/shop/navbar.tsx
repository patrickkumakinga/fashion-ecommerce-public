
"use client";

import { useState } from "react";
import Link from "next/link";
import { useCart } from "@/context/cart-context";

export default function Navbar() {
  const { totalItems } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
        {/* Logo */}
        <Link
          href="/"
          className="text-lg font-bold tracking-tight sm:text-xl"
          onClick={() => setMenuOpen(false)}
        >
          Fashion by <span className="text-rose-600">S!mpleCode</span>
        </Link>

        {/* Navigation ordinateur */}
        <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
          <Link href="/" className="hover:text-rose-600">
            Accueil
          </Link>
          <Link href="/#catalogue" className="hover:text-rose-600">
            Boutique
          </Link>
          <Link href="/#apropos" className="hover:text-rose-600">
            À propos
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          {/* Panier */}
          <Link
            href="/cart"
            className="flex items-center gap-2 rounded-full bg-black px-3 py-2 text-sm font-medium text-white transition hover:bg-rose-600 sm:px-4"
          >
            <span>🛍️</span>
            <span className="hidden sm:inline">Panier</span>
            <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-white px-1 text-xs font-bold text-black">
              {totalItems}
            </span>
          </Link>

          {/* Bouton mobile */}
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"}
            aria-expanded={menuOpen}
            className="rounded-lg border px-3 py-2 text-xl md:hidden"
          >
            {menuOpen ? "✕" : "☰"}
          </button>
        </div>
      </div>

      {/* Menu déroulant mobile */}
      {menuOpen && (
        <nav className="border-t bg-white px-5 py-4 md:hidden">
          <div className="flex flex-col gap-4 text-sm font-medium">
            <Link href="/" onClick={() => setMenuOpen(false)}>
              Accueil
            </Link>
            <Link href="/#catalogue" onClick={() => setMenuOpen(false)}>
              Boutique
            </Link>
            <Link href="/#apropos" onClick={() => setMenuOpen(false)}>
              À propos
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
