
"use server";

import { signIn } from "@/auth";
import { AuthError } from "next-auth";
import { z } from "zod";

export type LoginState = {
  error?: string;
};

const loginSchema = z.object({
  email: z.string().email("Adresse email invalide."),
  password: z.string().min(1, "Le mot de passe est obligatoire."),
});

export async function loginAction(
  _prevState: LoginState,
  formData: FormData
): Promise<LoginState> {
  const validatedFields = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!validatedFields.success) {
    return {
      error: "Veuillez vérifier votre adresse email et votre mot de passe.",
    };
  }

  try {
    await signIn("credentials", {
      email: validatedFields.data.email,
      password: validatedFields.data.password,
      redirectTo: "/admin/dashboard",
    });

    return {};
  } catch (error) {
    if (error instanceof AuthError) {
      return {
        error: "Adresse email ou mot de passe incorrect.",
      };
    }

    throw error;
  }
}
