
import { config } from "dotenv";

// Charger les variables avant les imports de la base
config({ path: ".env.local" });

async function seedCategories() {
  // Importer la base seulement après le chargement des variables
  const { db } = await import("../db");
  const { categories } = await import("../db/schema");

  const defaultCategories = [
    {
      name: "Vêtements",
      slug: "vetements",
      description: "Chemises, pantalons, robes et autres vêtements.",
    },
    {
      name: "Chaussures",
      slug: "chaussures",
      description: "Chaussures pour différentes occasions.",
    },
    {
      name: "Accessoires",
      slug: "accessoires",
      description: "Montres, ceintures et autres accessoires.",
    },
    {
      name: "Sacs",
      slug: "sacs",
      description: "Sacs et articles de rangement.",
    },
  ];

  for (const category of defaultCategories) {
    await db
      .insert(categories)
      .values(category)
      .onConflictDoNothing({ target: categories.slug });
  }

  console.log("Catégories créées avec succès !");
  process.exit(0);
}

seedCategories().catch((error) => {
  console.error("Erreur :", error);
  process.exit(1);
});
