
import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { orders, orderItems } from "@/db/schema";
import { requireAdmin } from "@/lib/permissions";
import { updateOrderStatusAction } from "./actions";
import AdminSidebar from "@/components/admin/sidebar";

const statusLabels = {
  PENDING: "En attente",
  CONFIRMED: "Confirmée",
  SHIPPED: "Expédiée",
  DELIVERED: "Livrée",
  CANCELLED: "Annulée",
} as const;

type OrderStatus = keyof typeof statusLabels;

const allowedTransitions: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

type OrderDetailsProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    feedback?: string;
  }>;
};

const feedbackMessages: Record<
  string,
  { title: string; message: string; color: string }
> = {
  success: {
    title: "Mise à jour réussie",
    message:
      "Le statut de la commande et les stocks ont été mis à jour.",
    color: "border-green-200 bg-green-50 text-green-800",
  },
  stock_insufficient: {
    title: "Stock insuffisant",
    message:
      "Impossible de confirmer cette commande. La quantité disponible est insuffisante pour un ou plusieurs articles. Vérifiez votre inventaire.",
    color: "border-orange-200 bg-orange-50 text-orange-800",
  },
  variant_unavailable: {
    title: "Variante indisponible",
    message:
      "Une variante de cette commande n'est plus disponible. Vérifiez le produit et ses variantes.",
    color: "border-orange-200 bg-orange-50 text-orange-800",
  },
  stock_restore_failed: {
    title: "Restauration impossible",
    message:
      "Le stock n'a pas pu être restauré. Vérifiez les produits concernés.",
    color: "border-red-200 bg-red-50 text-red-800",
  },
  invalid_transition: {
    title: "Changement non autorisé",
    message: "Cette transition de statut n'est pas autorisée.",
    color: "border-orange-200 bg-orange-50 text-orange-800",
  },
  order_not_found: {
    title: "Commande introuvable",
    message: "Cette commande n'existe plus.",
    color: "border-red-200 bg-red-50 text-red-800",
  },
  unexpected: {
    title: "Une erreur est survenue",
    message:
      "La mise à jour n'a pas pu être effectuée. Veuillez réessayer.",
    color: "border-red-200 bg-red-50 text-red-800",
  },
};

async function OrderDetailsContent({
  params,
  searchParams,
}: OrderDetailsProps) {
  await connection();
  const user = await requireAdmin();

  const { id } = await params;
  const { feedback } = await searchParams;

  const orderId = Number(id);

  if (!Number.isSafeInteger(orderId) || orderId <= 0) {
    notFound();
  }

  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);

  if (!order) {
    notFound();
  }

  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, orderId));

  const whatsappPhone = order.customerPhone.replace(/\D/g, "");

  const whatsappMessage = [
    `Bonjour ${order.customerName},`,
    "",
    `Nous vous contactons concernant votre commande ${order.orderNumber} chez Fashion by S!mpleCode.`,
    `Montant : ${Number(order.total).toFixed(2)} ${order.currency}`,
    `Statut actuel : ${statusLabels[order.status]}`,
    "",
    "Merci pour votre confiance.",
  ].join("\n");

  const whatsappUrl = whatsappPhone
    ? `https://wa.me/${whatsappPhone}?text=${encodeURIComponent(whatsappMessage)}`
    : null;

  const nextStatuses = allowedTransitions[order.status as OrderStatus];
  const feedbackInfo = feedback
    ? feedbackMessages[feedback]
    : null;

  return (
    <div className="flex min-h-screen bg-[#f5f3ef]">
      <AdminSidebar role={user.role} />
      <main className="min-w-0 flex-1 p-4 sm:p-8">
        <div className="mx-auto max-w-5xl">
        {feedbackInfo && (
          <div
            role="alert"
            className={`mb-6 rounded-xl border p-4 ${feedbackInfo.color}`}
          >
            <p className="font-semibold">{feedbackInfo.title}</p>
            <p className="mt-1 text-sm">{feedbackInfo.message}</p>
          </div>
        )}

        <Link
          href="/admin/orders"
          className="text-sm text-gray-600 underline hover:text-black"
        >
          ← Retour aux commandes
        </Link>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-gray-500">
              Fashion Store / Commandes / Détails
            </p>

            <h1 className="mt-2 text-3xl font-semibold">
              {order.orderNumber}
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              Commande passée le{" "}
              {new Date(order.createdAt).toLocaleString("fr-FR")}
            </p>
          </div>

          <span className="rounded-full bg-white px-4 py-2 text-sm font-medium">
            {statusLabels[order.status]}
          </span>
        </div>

        {/* Gestion du statut */}
        <section className="mt-8 rounded-xl border bg-white p-6">
          <h2 className="text-lg font-semibold">
            Gestion de la commande
          </h2>

          <div className="mt-4">
            <p className="text-sm text-gray-500">
              Gestion du stock :
            </p>

            <p
              className={`mt-1 text-sm font-medium ${
                order.stockDeducted
                  ? "text-green-700"
                  : "text-gray-600"
              }`}
            >
              {order.stockDeducted
                ? "Stock déduit"
                : "Stock non déduit"}
            </p>
          </div>

          {nextStatuses.length > 0 ? (
            <form
              action={updateOrderStatusAction}
              className="mt-6 flex flex-col gap-3 sm:flex-row"
            >
              <input
                type="hidden"
                name="orderId"
                value={order.id}
              />

              <select
                name="status"
                required
                defaultValue=""
                className="min-w-0 flex-1 rounded-lg border px-4 py-3"
              >
                <option value="" disabled>
                  Choisir le nouveau statut
                </option>

                {nextStatuses.map((status) => (
                  <option key={status} value={status}>
                    {statusLabels[status]}
                  </option>
                ))}
              </select>

              <button
                type="submit"
                className="rounded-lg bg-black px-6 py-3 text-sm font-medium text-white hover:bg-gray-800"
              >
                Mettre à jour
              </button>
            </form>
          ) : (
            <p className="mt-4 text-sm text-gray-500">
              Cette commande a atteint un statut final. Aucun changement
              supplémentaire n'est autorisé.
            </p>
          )}
        </section>

        {/* Informations client */}
        <section className="mt-6 rounded-xl border bg-white p-6">
          <h2 className="text-lg font-semibold">
            Informations du client
          </h2>

          <div className="mt-5 grid gap-5 md:grid-cols-2">
            <div>
              <p className="text-sm text-gray-500">Nom</p>
              <p className="mt-1 font-medium">{order.customerName}</p>
            </div>

            <div>
              <p className="text-sm text-gray-500">Téléphone</p>
              <p className="mt-1 font-medium">{order.customerPhone}</p>
            </div>

            <div>
              <p className="text-sm text-gray-500">
                Adresse de livraison
              </p>
              <p className="mt-1 font-medium">{order.deliveryAddress}</p>
            </div>

            <div>
              <p className="text-sm text-gray-500">Ville</p>
              <p className="mt-1 font-medium">{order.city}</p>
            </div>
          </div>

          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex rounded-lg bg-green-600 px-5 py-3 text-sm font-medium text-white hover:bg-green-700"
            >
              Contacter le client sur WhatsApp
            </a>
          )}
        </section>

        {/* Articles commandés */}
        <section className="mt-6 rounded-xl border bg-white p-6">
          <h2 className="text-lg font-semibold">
            Articles commandés
          </h2>

          <div className="mt-5 space-y-4">
            {items.length === 0 ? (
              <p className="text-gray-500">
                Aucun article trouvé pour cette commande.
              </p>
            ) : (
              items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap justify-between gap-4 border-b pb-4 last:border-0"
                >
                  <div>
                    <p className="font-medium">{item.productName}</p>

                    {(item.variantSize || item.variantColor) && (
                      <p className="mt-1 text-sm text-gray-500">
                        {item.variantSize && `Taille : ${item.variantSize}`}
                        {item.variantSize && item.variantColor && " · "}
                        {item.variantColor && `Couleur : ${item.variantColor}`}
                      </p>
                    )}

                    <p className="mt-1 text-sm text-gray-500">
                      Quantité : {item.quantity}
                    </p>

                    <p className="text-sm text-gray-500">
                      Prix unitaire : {Number(item.unitPrice).toFixed(2)}{" "}
                      {order.currency}
                    </p>
                  </div>

                  <p className="font-semibold">
                    {Number(item.subtotal).toFixed(2)} {order.currency}
                  </p>
                </div>
              ))
            )}
          </div>

          <div className="mt-6 flex justify-between border-t pt-5 text-lg font-semibold">
            <span>Total</span>
            <span>
              {Number(order.total).toFixed(2)} {order.currency}
            </span>
          </div>
        </section>
        </div>
      </main>
    </div>
  );
}

export default function OrderDetailsPage({
  params,
  searchParams,
}: OrderDetailsProps) {
  return (
    <Suspense
      fallback={<div className="p-8">Chargement de la commande...</div>}
    >
      <OrderDetailsContent
        params={params}
        searchParams={searchParams}
      />
    </Suspense>
  );
}
