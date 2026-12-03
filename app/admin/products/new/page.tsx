
import { Suspense } from "react";
import { connection } from "next/server";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { requireAdmin } from "@/lib/permissions";
import ProductForm from "./product-form";

async function NewProductContent() {
  await connection();
  await requireAdmin();

  const categoryList = await db
    .select({
      id: categories.id,
      name: categories.name,
    })
    .from(categories);

  return <ProductForm categories={categoryList} />;
}

export default function NewProductPage() {
  return (
    <Suspense fallback={<p className="p-8">Chargement du formulaire...</p>}>
      <NewProductContent />
    </Suspense>
  );
}
