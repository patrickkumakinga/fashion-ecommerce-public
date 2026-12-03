
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { count, eq, and, sum, desc } from "drizzle-orm";

import { db } from "@/db";
import { products, orders } from "@/db/schema";
import { requireAdmin } from "@/lib/permissions";
import AdminSidebar from "@/components/admin/sidebar";

async function DashboardContent() {
  await connection();

  const user = await requireAdmin();

  const [
    [productsCount],
    [ordersCount],
    [pendingCount],
    [confirmedCount],
    [deliveredCount],
    [cancelledCount],
    [deliveredUSD],
    [deliveredCDF],
    recentOrders,
  ] = await Promise.all([
    db.select({ value: count() })
      .from(products)
      .where(eq(products.isActive, true)),

    db.select({ value: count() })
      .from(orders),

    db.select({ value: count() })
      .from(orders)
      .where(eq(orders.status, "PENDING")),

    db.select({ value: count() })
      .from(orders)
      .where(eq(orders.status, "CONFIRMED")),

    db.select({ value: count() })
      .from(orders)
      .where(eq(orders.status, "DELIVERED")),

    db.select({ value: count() })
      .from(orders)
      .where(eq(orders.status, "CANCELLED")),

    db.select({ value: sum(orders.total) })
      .from(orders)
      .where(
        and(
          eq(orders.status, "DELIVERED"),
          eq(orders.currency, "USD")
        )
      ),

    db.select({ value: sum(orders.total) })
      .from(orders)
      .where(
        and(
          eq(orders.status, "DELIVERED"),
          eq(orders.currency, "CDF")
        )
      ),

    db.select()
      .from(orders)
      .orderBy(desc(orders.createdAt))
      .limit(5),
  ]);

  const statistics = {
    products: productsCount.value,
    orders: ordersCount.value,
    pending: pendingCount.value,
    confirmed: confirmedCount.value,
    delivered: deliveredCount.value,
    cancelled: cancelledCount.value,
    revenueUSD: Number(deliveredUSD.value ?? 0),
    revenueCDF: Number(deliveredCDF.value ?? 0),
  };

  const cards = [
    {
      label: "Produits actifs",
      value: statistics.products.toLocaleString("fr-FR"),
      description: "Produits disponibles",
    },
    {
      label: "Total commandes",
      value: statistics.orders.toLocaleString("fr-FR"),
      description: "Toutes les commandes",
    },
    {
      label: "En attente",
      value: statistics.pending.toLocaleString("fr-FR"),
      description: "Commandes à traiter",
    },
    {
      label: "Confirmées",
      value: statistics.confirmed.toLocaleString("fr-FR"),
      description: "Commandes confirmées",
    },
    {
      label: "Commandes livrées",
      value: statistics.delivered.toLocaleString("fr-FR"),
      description: "Commandes terminées",
    },
    {
      label: "Commandes annulées",
      value: statistics.cancelled.toLocaleString("fr-FR"),
      description: "Commandes annulées",
    },
    {
      label: "Chiffre d'affaires USD",
      value: `${statistics.revenueUSD.toLocaleString("fr-FR")} $`,
      description: "Commandes livrées uniquement",
    },
    {
      label: "Chiffre d'affaires CDF",
      value: `${statistics.revenueCDF.toLocaleString("fr-FR")} FC`,
      description: "Commandes livrées uniquement",
    },
  ];

  const statusLabels: Record<string, string> = {
    PENDING: "En attente",
    CONFIRMED: "Confirmée",
    SHIPPED: "Expédiée",
    DELIVERED: "Livrée",
    CANCELLED: "Annulée",
  };

  const statusColors: Record<string, string> = {
    PENDING: "bg-yellow-100 text-yellow-700",
    CONFIRMED: "bg-blue-100 text-blue-700",
    SHIPPED: "bg-purple-100 text-purple-700",
    DELIVERED: "bg-green-100 text-green-700",
    CANCELLED: "bg-red-100 text-red-700",
  };

  return (
    <div className="flex min-h-screen bg-[#f5f3ef]">
      <AdminSidebar role={user.role} />

      <main className="min-w-0 flex-1 p-4 sm:p-8">
        <div className="mx-auto max-w-6xl">
          <p className="text-sm text-gray-500">
            Fashion Store / Dashboard
          </p>

          <h1 className="mt-4 text-3xl font-semibold">
            Bienvenue, {user.name}
          </h1>

          <p className="mt-2 text-gray-500">
            Gérez votre boutique depuis votre espace.
          </p>

          {/* Statistiques */}
          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
              >
                <p className="text-sm font-medium text-gray-500">
                  {item.label}
                </p>

                <p className="mt-3 text-2xl font-bold text-gray-900">
                  {item.value}
                </p>

                <p className="mt-2 text-xs text-gray-400">
                  {item.description}
                </p>
              </div>
            ))}
          </div>

          {/* Dernières commandes */}
          <section className="mt-12 rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold">
                  Dernières commandes
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Les 5 commandes les plus récentes.
                </p>
              </div>

              <Link
                href="/admin/orders"
                className="text-sm font-semibold text-rose-600 hover:underline"
              >
                Voir toutes les commandes →
              </Link>
            </div>

            {recentOrders.length === 0 ? (
              <p className="py-8 text-center text-sm text-gray-500">
                Aucune commande enregistrée pour le moment.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead>
                    <tr className="border-b text-gray-500">
                      <th className="px-3 py-3 font-medium">Commande</th>
                      <th className="px-3 py-3 font-medium">Client</th>
                      <th className="px-3 py-3 font-medium">Date</th>
                      <th className="px-3 py-3 font-medium">Montant</th>
                      <th className="px-3 py-3 font-medium">Statut</th>
                      <th className="px-3 py-3 font-medium">Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {recentOrders.map((order) => (
                      <tr
                        key={order.id}
                        className="border-b last:border-0 hover:bg-gray-50"
                      >
                        <td className="px-3 py-4 font-semibold">
                          {order.orderNumber}
                        </td>

                        <td className="px-3 py-4">
                          {order.customerName}
                        </td>

                        <td className="px-3 py-4 text-gray-500">
                          {new Intl.DateTimeFormat("fr-FR", {
                            dateStyle: "short",
                          }).format(order.createdAt)}
                        </td>

                        <td className="px-3 py-4 font-medium">
                          {Number(order.total).toLocaleString("fr-FR")}{" "}
                          {order.currency}
                        </td>

                        <td className="px-3 py-4">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              statusColors[order.status] ??
                              "bg-gray-100 text-gray-600"
                            }`}
                          >
                            {statusLabels[order.status] ?? order.status}
                          </span>
                        </td>

                        <td className="px-3 py-4">
                          <Link
                            href={`/admin/orders/${order.id}`}
                            className="font-semibold text-rose-600 hover:underline"
                          >
                            Détails
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          Chargement du tableau de bord...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
