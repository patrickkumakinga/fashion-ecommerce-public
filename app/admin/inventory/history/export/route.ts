
import { and, desc, eq, gte, ilike, lt, type SQL } from "drizzle-orm";

import { db } from "@/db";
import { stockMovements, orders, users } from "@/db/schema";
import { requireAdmin } from "@/lib/permissions";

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

function parseDate(value: string | null): Date | null {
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

function escapeCsv(value: unknown): string {
  let text = value == null ? "" : String(value);

  // Éviter l'interprétation des cellules comme des formules Excel.
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }

  return `"${text.replace(/"/g, '""')}"`;
}

export async function GET(request: Request) {
  await requireAdmin();

  const { searchParams } = new URL(request.url);

  const search = searchParams.get("q")?.trim() ?? "";

  const selectedType = validTypes.includes(
    searchParams.get("type") ?? ""
  )
    ? searchParams.get("type")!
    : "";

  const requestedPeriod = searchParams.get("period") ?? "all";
  const period = validPeriods.includes(requestedPeriod)
    ? requestedPeriod
    : "all";

  const conditions: SQL[] = [];

  if (search) {
    conditions.push(
      ilike(stockMovements.productName, `%${search}%`)
    );
  }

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
    startDate = parseDate(searchParams.get("from"));

    const toDate = parseDate(searchParams.get("to"));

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
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(stockMovements.createdAt));

  const headers = [
    "ID",
    "Date",
    "Produit",
    "Taille",
    "Couleur",
    "Type de mouvement",
    "Variation",
    "Stock avant",
    "Stock après",
    "Commande",
    "Administrateur",
    "Note",
  ];

  const rows = movements.map((movement) => [
    movement.id,
    movement.createdAt.toLocaleString("fr-FR"),
    movement.productName,
    movement.variantSize,
    movement.variantColor,
    movementLabels[movement.type] ?? movement.type,
    movement.quantityChange,
    movement.stockBefore,
    movement.stockAfter,
    movement.orderNumber,
    movement.adminName,
    movement.note,
  ]);

  const csv = [
    headers.map(escapeCsv).join(";"),
    ...rows.map((row) => row.map(escapeCsv).join(";")),
  ].join("\r\n");

  // BOM UTF-8 pour préserver les accents dans Excel.
  const content = "\uFEFF" + csv;

  return new Response(content, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="historique-stocks.csv"',
      "Cache-Control": "no-store",
    },
  });
}
