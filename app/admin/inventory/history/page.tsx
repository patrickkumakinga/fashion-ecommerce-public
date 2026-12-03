
import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import {
  and,
  count,
  desc,
  eq,
  gte,
  ilike,
  lt,
  type SQL,
} from "drizzle-orm";

import { db } from "@/db";
import {
  stockMovements,
  orders,
  users,
} from "@/db/schema";
import { requireAdmin } from "@/lib/permissions";
import AdminSidebar from "@/components/admin/sidebar";

type HistorySearchParams = {
  q?: string;
  type?: string;
  period?: string;
  from?: string;
  to?: string;
  page?: string;
};

type StockHistoryProps = {
  searchParams: Promise<HistorySearchParams>;
};

const ITEMS_PER_PAGE = 20;

const movementLabels: Record<string, string> = {
  INITIAL: "Stock initial",
  SALE: "Vente",
  CANCELLATION: "Annulation",
  ADJUSTMENT: "Ajustement",
  RESTOCK: "Réapprovisionnement",
};

const validTypes = [
  "INITIAL",
  "SALE",
  "CANCELLATION",
  "ADJUSTMENT",
  "RESTOCK",
];

const validPeriods = ["all", "today", "7days", "30days", "custom"];

function parseDate(value?: string): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const date = new Date(`${value}T00:00:00`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    return null;
  }

  return date;
}

async function StockHistoryContent({
  searchParams,
}: StockHistoryProps) {
  await connection();
  const user = await requireAdmin();

  const params = await searchParams;

  const search = params.q?.trim() ?? "";

  const selectedType = validTypes.includes(params.type ?? "")
    ? params.type!
    : "";

  const period = validPeriods.includes(params.period ?? "")
    ? params.period!
    : "all";

  const requestedPage = Number(params.page ?? "1");

  const safePage =
    Number.isSafeInteger(requestedPage) && requestedPage > 0
      ? requestedPage
      : 1;

  const conditions: SQL[] = [];

  // Recherche par nom de produit
  if (search) {
    conditions.push(
      ilike(stockMovements.productName, `%${search}%`)
    );
  }

  // Filtre par type
  if (selectedType) {
    conditions.push(
      eq(
        stockMovements.type,
        selectedType as
          | "INITIAL"
          | "SALE"
          | "CANCELLATION"
          | "ADJUSTMENT"
          | "RESTOCK"
      )
    );
  }

  // Filtre par période
  const now = new Date();
  let startDate: Date | null = null;
  let endDate: Date | null = null;

  if (period === "today") {
    startDate = new Date(now);
    startDate.setHours(0, 0, 0, 0);

    endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 1);
  }

  if (period === "7days") {
    startDate = new Date(now);
    startDate.setDate(startDate.getDate() - 6);
    startDate.setHours(0, 0, 0, 0);
  }

  if (period === "30days") {
    startDate = new Date(now);
    startDate.setDate(startDate.getDate() - 29);
    startDate.setHours(0, 0, 0, 0);
  }

  if (period === "custom") {
    startDate = parseDate(params.from);
    const toDate = parseDate(params.to);

    if (toDate) {
      endDate = new Date(toDate);
      endDate.setDate(endDate.getDate() + 1);
    }
  }

  if (startDate) {
    conditions.push(gte(stockMovements.createdAt, startDate));
  }

  if (endDate) {
    conditions.push(lt(stockMovements.createdAt, endDate));
  }

  const whereCondition = conditions.length
    ? and(...conditions)
    : undefined;

  // Nombre total de mouvements correspondant aux filtres
  const [countResult] = await db
    .select({ total: count() })
    .from(stockMovements)
    .where(whereCondition);

  const totalMovements = Number(countResult.total);

  const totalPages = Math.ceil(totalMovements / ITEMS_PER_PAGE);

  const currentPage =
    totalPages === 0
      ? 1
      : Math.min(safePage, totalPages);

  const offset = (currentPage - 1) * ITEMS_PER_PAGE;

  const firstResult =
    totalMovements === 0 ? 0 : offset + 1;

  const lastResult = Math.min(
    offset + ITEMS_PER_PAGE,
    totalMovements
  );

  // Récupération des mouvements de la page actuelle
  const movements = await db
    .select({
      id: stockMovements.id,
      productName: stockMovements.productName,
      variantSize: stockMovements.variantSize,
      variantColor: stockMovements.variantColor,
      type: stockMovements.type,
      quantityChange: stockMovements.quantityChange,
      stockBefore: stockMovements.stockBefore,
      stockAfter: stockMovements.stockAfter,
      note: stockMovements.note,
      createdAt: stockMovements.createdAt,
      orderNumber: orders.orderNumber,
      adminName: users.name,
    })
    .from(stockMovements)
    .leftJoin(orders, eq(stockMovements.orderId, orders.id))
    .leftJoin(users, eq(stockMovements.userId, users.id))
    .where(whereCondition)
    .orderBy(
      desc(stockMovements.createdAt),
      desc(stockMovements.id)
    )
    .limit(ITEMS_PER_PAGE)
    .offset(offset);

  // Conservation des filtres dans les liens de pagination
  function buildPageHref(page: number) {
    const query = new URLSearchParams();

    if (search) query.set("q", search);
    if (selectedType) query.set("type", selectedType);
    if (period !== "all") query.set("period", period);

    if (params.from) query.set("from", params.from);
    if (params.to) query.set("to", params.to);

    query.set("page", String(page));

    return `/admin/inventory/history?${query.toString()}`;
  }

  // URL d'export CSV avec conservation des filtres actifs
  function buildExportHref() {
    const query = new URLSearchParams();

    if (search) query.set("q", search);
    if (selectedType) query.set("type", selectedType);
    if (period !== "all") query.set("period", period);

    if (params.from) query.set("from", params.from);
    if (params.to) query.set("to", params.to);

    return `/admin/inventory/history/export?${query.toString()}`;
  }

  return (
    <div className="flex min-h-screen bg-[#f5f3ef]">
      <AdminSidebar role={user.role} />
      <main className="min-w-0 flex-1 p-4 sm:p-8">
        <div className="mx-auto max-w-7xl">
        <p className="text-sm text-gray-500">
          Fashion Store / Administration / Stocks / Historique
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold">
              Historique des stocks
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              Consultez toutes les entrées et sorties de marchandises.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <a
              href={buildExportHref()}
              className="rounded-lg bg-green-700 px-5 py-3 text-sm font-medium text-white hover:bg-green-800"
            >
              ↓ Exporter CSV
            </a>

            <Link
              href="/admin/inventory"
              className="rounded-lg border bg-white px-5 py-3 text-sm hover:bg-gray-50"
            >
              Retour à l'inventaire
            </Link>
          </div>
        </div>

        {/* FILTRES */}
        <section className="mt-8 rounded-xl border bg-white p-5">
          <h2 className="font-semibold">Filtrer les mouvements</h2>

          <form
            method="GET"
            action="/admin/inventory/history"
            className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            <div>
              <label
                htmlFor="q"
                className="mb-2 block text-sm font-medium"
              >
                Rechercher un produit
              </label>

              <input
                id="q"
                type="search"
                name="q"
                defaultValue={search}
                placeholder="Nom du produit..."
                className="w-full rounded-lg border px-4 py-3 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="type"
                className="mb-2 block text-sm font-medium"
              >
                Type de mouvement
              </label>

              <select
                id="type"
                name="type"
                defaultValue={selectedType}
                className="w-full rounded-lg border px-4 py-3 text-sm"
              >
                <option value="">Tous les mouvements</option>

                {validTypes.map((type) => (
                  <option key={type} value={type}>
                    {movementLabels[type]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="period"
                className="mb-2 block text-sm font-medium"
              >
                Période
              </label>

              <select
                id="period"
                name="period"
                defaultValue={period}
                className="w-full rounded-lg border px-4 py-3 text-sm"
              >
                <option value="all">Toutes les périodes</option>
                <option value="today">Aujourd'hui</option>
                <option value="7days">7 derniers jours</option>
                <option value="30days">30 derniers jours</option>
                <option value="custom">Période personnalisée</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                className="w-full rounded-lg bg-black px-5 py-3 text-sm font-medium text-white hover:bg-gray-800"
              >
                Appliquer les filtres
              </button>
            </div>

            <div>
              <label
                htmlFor="from"
                className="mb-2 block text-sm font-medium"
              >
                Date de début
              </label>

              <input
                id="from"
                type="date"
                name="from"
                defaultValue={params.from ?? ""}
                className="w-full rounded-lg border px-4 py-3 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="to"
                className="mb-2 block text-sm font-medium"
              >
                Date de fin
              </label>

              <input
                id="to"
                type="date"
                name="to"
                defaultValue={params.to ?? ""}
                className="w-full rounded-lg border px-4 py-3 text-sm"
              />
            </div>

            <div className="flex items-end">
              <Link
                href="/admin/inventory/history"
                className="w-full rounded-lg border px-5 py-3 text-center text-sm hover:bg-gray-50"
              >
                Réinitialiser
              </Link>
            </div>
          </form>

          {period === "custom" && (
            <p className="mt-3 text-xs text-gray-500">
              Sélectionnez les dates de début et de fin pour votre recherche.
            </p>
          )}
        </section>

        {/* HISTORIQUE */}
        <section className="mt-8 overflow-hidden rounded-xl border bg-white">
          <div className="border-b p-5">
            <h2 className="font-semibold">
              Historique des mouvements
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              {totalMovements} mouvement(s) au total
            </p>
          </div>

          {movements.length === 0 ? (
            <div className="p-10 text-center text-gray-500">
              Aucun mouvement ne correspond à vos critères.
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1050px] text-left text-sm">
                  <thead className="bg-gray-50 text-gray-500">
                    <tr>
                      <th className="px-5 py-4">Date</th>
                      <th className="px-5 py-4">Produit</th>
                      <th className="px-5 py-4">Type</th>
                      <th className="px-5 py-4">Variation</th>
                      <th className="px-5 py-4">Stock avant</th>
                      <th className="px-5 py-4">Stock après</th>
                      <th className="px-5 py-4">Commande</th>
                      <th className="px-5 py-4">Administrateur</th>
                    </tr>
                  </thead>

                  <tbody>
                    {movements.map((movement) => (
                      <tr key={movement.id} className="border-t">
                        <td className="whitespace-nowrap px-5 py-4">
                          {movement.createdAt.toLocaleString("fr-FR")}
                        </td>

                        <td className="px-5 py-4">
                          <p className="font-medium">
                            {movement.productName}
                          </p>

                          <p className="mt-1 text-xs text-gray-500">
                            {[movement.variantSize, movement.variantColor]
                              .filter(Boolean)
                              .join(" · ") || "Produit simple"}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium">
                            {movementLabels[movement.type] ?? movement.type}
                          </span>
                        </td>

                        <td
                          className={`px-5 py-4 font-semibold ${
                            movement.quantityChange < 0
                              ? "text-red-600"
                              : movement.quantityChange > 0
                                ? "text-green-700"
                                : "text-gray-500"
                          }`}
                        >
                          {movement.quantityChange > 0 ? "+" : ""}
                          {movement.quantityChange}
                        </td>

                        <td className="px-5 py-4">
                          {movement.stockBefore}
                        </td>

                        <td className="px-5 py-4 font-semibold">
                          {movement.stockAfter}
                        </td>

                        <td className="px-5 py-4">
                          {movement.orderNumber ?? "—"}
                        </td>

                        <td className="px-5 py-4">
                          {movement.adminName ?? "Inconnu"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* PAGINATION */}
              <div className="flex flex-col gap-4 border-t p-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-gray-500">
                  Affichage de {firstResult} à {lastResult} sur{" "}
                  {totalMovements} mouvements
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={buildPageHref(1)}
                    aria-disabled={currentPage === 1}
                    className={`rounded-lg border px-3 py-2 text-sm ${
                      currentPage === 1
                        ? "pointer-events-none opacity-40"
                        : "hover:bg-gray-50"
                    }`}
                  >
                    Première
                  </Link>

                  <Link
                    href={buildPageHref(currentPage - 1)}
                    aria-disabled={currentPage === 1}
                    className={`rounded-lg border px-3 py-2 text-sm ${
                      currentPage === 1
                        ? "pointer-events-none opacity-40"
                        : "hover:bg-gray-50"
                    }`}
                  >
                    Précédent
                  </Link>

                  <span className="px-3 py-2 text-sm font-medium">
                    Page {currentPage} / {totalPages}
                  </span>

                  <Link
                    href={buildPageHref(currentPage + 1)}
                    aria-disabled={currentPage === totalPages}
                    className={`rounded-lg border px-3 py-2 text-sm ${
                      currentPage === totalPages
                        ? "pointer-events-none opacity-40"
                        : "hover:bg-gray-50"
                    }`}
                  >
                    Suivant
                  </Link>

                  <Link
                    href={buildPageHref(totalPages)}
                    aria-disabled={currentPage === totalPages}
                    className={`rounded-lg border px-3 py-2 text-sm ${
                      currentPage === totalPages
                        ? "pointer-events-none opacity-40"
                        : "hover:bg-gray-50"
                    }`}
                  >
                    Dernière
                  </Link>
                </div>
              </div>
            </>
          )}
        </section>
        </div>
      </main>
    </div>
  );
}

export default function StockHistoryPage({
  searchParams,
}: StockHistoryProps) {
  return (
    <Suspense
      fallback={<p className="p-8">Chargement de l'historique...</p>}
    >
      <StockHistoryContent searchParams={searchParams} />
    </Suspense>
  );
}
