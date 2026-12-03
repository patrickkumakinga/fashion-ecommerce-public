
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";

type SidebarProps = {
  role: "OWNER" | "ADMIN";
};

export default function AdminSidebar({ role }: SidebarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();

  const menu = [
    {
      label: "Vue d'ensemble",
      href: "/admin/dashboard",
    },
    {
      label: "Produits",
      href: "/admin/products",
    },
    {
      label: "Catégories",
      href: "/admin/categories",
    },
    {
      label: "Commandes",
      href: "/admin/orders",
    },
    {
      label: "Stocks",
      href: "/admin/inventory",
    },
  ];

  if (role === "OWNER") {
    menu.push(
      {
        label: "Administrateurs",
        href: "/admin/settings/users",
      },
      {
        label: "Paramètres",
        href: "/admin/settings",
      }
    );
  }

  return (
    <>
      {/* Barre supérieure mobile */}
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b bg-white px-5 md:hidden">
        <h2 className="text-sm font-bold tracking-widest">
          FASHION STORE
        </h2>

        <button
          type="button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"}
          aria-expanded={menuOpen}
          className="rounded-lg border px-3 py-2 text-xl"
        >
          {menuOpen ? "✕" : "☰"}
        </button>
      </header>

      {/* Fond du menu mobile */}
      {menuOpen && (
        <button
          type="button"
          aria-label="Fermer le menu"
          onClick={() => setMenuOpen(false)}
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex min-h-screen w-64 flex-col border-r border-gray-200 bg-white p-6 transition-transform duration-300 md:sticky md:top-0 md:z-30 md:translate-x-0 ${
          menuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-10">
          <h2 className="text-xl font-semibold tracking-widest">
            FASHION STORE
          </h2>

          <p className="mt-2 text-xs text-gray-400">
            Administration
          </p>
        </div>

        <nav className="flex-1 space-y-2">
          {menu.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/admin/dashboard" &&
                pathname.startsWith(`${item.href}/`));

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={`block rounded-lg px-4 py-3 text-sm transition ${
                  isActive
                    ? "bg-gray-100 font-semibold text-black"
                    : "text-gray-600 hover:bg-gray-100 hover:text-black"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t pt-5">
          <p className="mb-3 text-xs text-gray-400">
            Rôle : {role}
          </p>

          <button
            type="button"
            onClick={() =>
              signOut({ callbackUrl: "/admin/login" })
            }
            className="w-full text-left text-sm text-red-600 hover:text-red-800"
          >
            Déconnexion
          </button>
        </div>
      </aside>
    </>
  );
}
