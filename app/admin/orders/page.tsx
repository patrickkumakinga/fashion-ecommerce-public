
import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { and, desc, eq, ilike, or } from "drizzle-orm";

import { db } from "@/db";
import { orders } from "@/db/schema";
import { requireAdmin } from "@/lib/permissions";
import AdminSidebar from "@/components/admin/sidebar";

const statuses = [
  "PENDING",
  "CONFIRMED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
] as const;

type OrderStatus = (typeof statuses)[number];

const statusLabels: Record<OrderStatus, string> = {
  PENDING: "En attente",
  CONFIRMED: "Confirmée",
  SHIPPED: "Expédiée",
  DELIVERED: "Livrée",
  CANCELLED: "Annulée",
};

type OrdersContentProps = {
  searchParams: Promise<{
    q?: string;
    status?: string;
  }>;
};

async function OrdersContent({ searchParams }: OrdersContentProps) {
  await connection();
  const user = await requireAdmin();

  const params = await searchParams;

  const search = params.q?.trim() ?? "";
  const selectedStatus = statuses.includes(
    params.status as OrderStatus
  )
    ? (params.status as OrderStatus)
    : undefined;

  const conditions = [];

  if (search) {
    conditions.push(
      or(
        ilike(orders.orderNumber, `%${search}%`),
        ilike(orders.customerName, `%${search}%`),
        ilike(orders.customerPhone, `%${search}%`)
      )!
    );
  }

  if (selectedStatus) {
    conditions.push(eq(orders.status, selectedStatus));
  }

  const orderList = await db
    .select()
    .from(orders)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(orders.createdAt));

  return (
    <div className="flex min-h-screen bg-[#f5f3ef]">
      <AdminSidebar role={user.role} />
      <main className="min-w-0 flex-1 p-4 sm:p-8">
        <div className="mx-auto max-w-6xl">
        <p className="text-sm text-gray-500">
          Fashion Store / Administration / Commandes
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold">
              Gestion des commandes
            </h1>

            <p className="mt-2 text-gray-500">
              {orderList.length} commande(s) trouvée(s)
            </p>
          </div>
        </div>

        {/* Recherche et filtres */}
        <form
          method="GET"
          className="mt-8 flex flex-col gap-3 rounded-xl border bg-white p-4 md:flex-row"
        >
          <input
            type="text"
            name="q"
            defaultValue={search}
            placeholder="Numéro, nom ou téléphone du client..."
            className="min-w-0 flex-1 rounded-lg border px-4 py-3 outline-none focus:border-black"
          />

          <select
            name="status"
            defaultValue={selectedStatus ?? ""}
            className="rounded-lg border px-4 py-3"
          >
            <option value="">Tous les statuts</option>

            {statuses.map((status) => (
              <option key={status} value={status}>
                {statusLabels[status]}
              </option>
            ))}
          </select>

          <button
            type="submit"
            className="rounded-lg bg-black px-6 py-3 text-white hover:bg-gray-800"
          >
            Rechercher
          </button>

          <Link
            href="/admin/orders"
            className="rounded-lg border px-6 py-3 text-center hover:bg-gray-50"
          >
            Réinitialiser
          </Link>
        </form>

        {/* Liste des commandes */}
        <div className="mt-6 overflow-x-auto rounded-xl border bg-white">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="border-b bg-gray-50 text-gray-600">
              <tr>
                <th className="px-5 py-4">Commande</th>
                <th className="px-5 py-4">Client</th>
                <th className="px-5 py-4">Téléphone</th>
                <th className="px-5 py-4">Date</th>
                <th className="px-5 py-4">Montant</th>
                <th className="px-5 py-4">Statut</th>
                <th className="px-5 py-4">Action</th>
              </tr>
            </thead>

            <tbody>
              {orderList.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-12 text-center text-gray-500"
                  >
                    Aucune commande trouvée.
                  </td>
                </tr>
              ) : (
                orderList.map((order) => (
                  <tr
                    key={order.id}
                    className="border-b last:border-0 hover:bg-gray-50"
                  >
                    <td className="px-5 py-4 font-medium">
                      {order.orderNumber}
                    </td>

                    <td className="px-5 py-4">
                      {order.customerName}
                    </td>

                    <td className="px-5 py-4">
                      {order.customerPhone}
                    </td>

                    <td className="px-5 py-4">
                      {new Date(order.createdAt).toLocaleDateString(
                        "fr-FR"
                      )}
                    </td>

                    <td className="px-5 py-4 font-medium">
                      {Number(order.total).toFixed(2)} {order.currency}
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium">
                        {statusLabels[order.status]}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="font-medium underline hover:text-gray-600"
                      >
                        Détails
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        </div>
      </main>
    </div>
  );
}

export default function AdminOrdersPage({
  searchParams,
}: OrdersContentProps) {
  return (
    <Suspense
      fallback={
        <div className="p-8">Chargement des commandes...</div>
      }
    >
      <OrdersContent searchParams={searchParams} />
    </Suspense>
  );
}
