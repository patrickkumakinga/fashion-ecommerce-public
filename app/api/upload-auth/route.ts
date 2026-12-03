
import { getUploadAuthParams } from "@imagekit/next/server";
import { requireAdmin } from "@/lib/permissions";

export async function GET() {
  // Vérifier les autorisations avant toute opération.
  await requireAdmin();

  try {
    const publicKey = process.env.IMAGEKIT_PUBLIC_KEY;
    const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;

    if (!publicKey || !privateKey) {
      return Response.json(
        { error: "Configuration ImageKit manquante." },
        { status: 500 }
      );
    }

    const { token, expire, signature } = getUploadAuthParams({
      publicKey,
      privateKey,
    });

    return Response.json(
      {
        token,
        expire,
        signature,
        publicKey,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("ImageKit authentication error:", error);

    return Response.json(
      { error: "Impossible de générer les autorisations ImageKit." },
      { status: 500 }
    );
  }
}
