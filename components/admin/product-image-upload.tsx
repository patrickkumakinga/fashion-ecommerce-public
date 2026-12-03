
"use client";

import { upload } from "@imagekit/next";
import { useRef, useState } from "react";

export type UploadedProductImage = {
  url: string;
  fileId: string;
  name: string;
};

type Props = {
  onImagesChange: (images: UploadedProductImage[]) => void;
};

export default function ProductImageUpload({ onImagesChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  const [images, setImages] = useState<UploadedProductImage[]>([]);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function handleUpload() {
    const files = inputRef.current?.files;

    if (!files || files.length === 0) {
      setError("Sélectionne au moins une image.");
      return;
    }

    const selectedFiles = Array.from(files);

    for (const file of selectedFiles) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        setError(`${file.name} : format non accepté.`);
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        setError(`${file.name} : taille maximale de 5 Mo.`);
        return;
      }
    }

    setError("");
    setUploading(true);
    setProgress(0);

    try {
      const uploaded: UploadedProductImage[] = [];

      for (let index = 0; index < selectedFiles.length; index++) {
        const file = selectedFiles[index];

        // Une nouvelle autorisation pour chaque image
        const response = await fetch("/api/upload-auth", {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error(
            "Impossible d'obtenir les autorisations ImageKit."
          );
        }

        const auth = await response.json();

        const result = await upload({
          file,
          fileName: file.name,
          token: auth.token,
          expire: auth.expire,
          signature: auth.signature,
          publicKey: auth.publicKey,
          folder: "/fashion-store/products",
          useUniqueFileName: true,
          onProgress: (event) => {
            const currentProgress = event.total
              ? (event.loaded / event.total) * 100
              : 0;

            setProgress(
              Math.round(
                ((index + currentProgress / 100) /
                  selectedFiles.length) *
                  100
              )
            );
          },
        });

        if (!result.url || !result.fileId) {
          throw new Error(
            `ImageKit n'a pas retourné les informations nécessaires pour ${file.name}.`
          );
        }

        uploaded.push({
          url: result.url,
          fileId: result.fileId,
          name: file.name,
        });
      }

      const updatedImages = [...images, ...uploaded];

      setImages(updatedImages);
      onImagesChange(updatedImages);

      if (inputRef.current) {
        inputRef.current.value = "";
      }

      setProgress(100);
    } catch (err) {
      console.error("ImageKit upload error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Une erreur est survenue pendant l'envoi."
      );
    } finally {
      setUploading(false);
    }
  }

  function removeImage(fileId: string) {
    const updatedImages = images.filter(
      (image) => image.fileId !== fileId
    );

    setImages(updatedImages);
    onImagesChange(updatedImages);
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="mb-2 block font-medium">
          Images du produit
        </label>

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          disabled={uploading}
          className="block w-full rounded-lg border p-3"
        />

        <p className="mt-1 text-sm text-gray-500">
          JPG, PNG ou WebP — 5 Mo maximum par image.
        </p>
      </div>

      <button
        type="button"
        onClick={handleUpload}
        disabled={uploading}
        className="rounded-lg bg-black px-4 py-2 text-white disabled:opacity-50"
      >
        {uploading ? "Envoi en cours..." : "Envoyer les images"}
      </button>

      {uploading && (
        <div className="space-y-1">
          <div className="h-2 w-full overflow-hidden rounded bg-gray-200">
            <div
              className="h-full bg-blue-600 transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>

          <p className="text-sm">{progress}%</p>
        </div>
      )}

      {error && (
        <p className="text-sm text-red-600">{error}</p>
      )}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {images.map((image) => (
          <div key={image.fileId} className="space-y-2">
            <img
              src={image.url}
              alt={image.name}
              className="h-32 w-full rounded-lg border object-cover"
            />

            <p className="truncate text-xs">{image.name}</p>

            <button
              type="button"
              onClick={() => removeImage(image.fileId)}
              disabled={uploading}
              className="text-sm text-red-600"
            >
              Retirer
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
