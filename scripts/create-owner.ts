
import { config } from "dotenv";

config({ path: ".env.local" });

import readline from "node:readline";
import { stdin, stdout } from "node:process";
import { hash } from "bcryptjs";
import { eq } from "drizzle-orm";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { users } from "../db/schema";

const rl = readline.createInterface({ input: stdin, output: stdout });

function ask(question: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(question, resolve);
  });
}

async function main() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL introuvable.");
  }

  const client = postgres(connectionString);
  const db = drizzle(client);

  try {
    const existingOwner = await db
      .select()
      .from(users)
      .where(eq(users.role, "OWNER"))
      .limit(1);

    if (existingOwner.length > 0) {
      console.log("Un propriétaire existe déjà.");
      return;
    }

    const name = (await ask("Nom du propriétaire : ")).trim();
    const email = (await ask("Adresse email : ")).trim().toLowerCase();
    const password = await ask("Mot de passe : ");

    if (!name || !email || password.length < 12) {
      throw new Error(
        "Informations invalides. Mot de passe : 12 caractères minimum."
      );
    }

    const passwordHash = await hash(password, 12);

    await db.insert(users).values({
      name,
      email,
      passwordHash,
      role: "OWNER",
    });

    console.log("Compte propriétaire créé avec succès !");
  } finally {
    rl.close();
    await client.end();
  }
}

main().catch((error) => {
  console.error("Erreur :", error.message);
  process.exitCode = 1;
});
