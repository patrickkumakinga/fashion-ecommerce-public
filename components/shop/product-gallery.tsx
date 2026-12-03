
"use client";

import { useState } from "react";

type GalleryImage = {
  id: number;
  url: string;
  alt: string;
  isPrimary: boolean;
};

type Props = {
  images: GalleryImage[];
  productName: string;
};

export default function ProductGallery({
  images,
  productName,
}: Props) {
  const initialIndex = Math.max(
    0,
    images.findIndex((image) => image.isPrimary)
  );

  const [activeIndex, setActiveIndex] = useState(initialIndex);

  if (images.length === 0) {
    return (
      <div className="flex aspect-[4/5] items-center justify-center rounded-2xl bg-gray-100 text-gray-400">
        Aucune image disponible
      </div>
    );
  }

  const activeImage = images[activeIndex];

  function showPrevious() {
    setActiveIndex((previous) =>
      previous === 0 ? images.length - 1 : previous - 1
    );
  }

  function showNext() {
    setActiveIndex((previous) =>
      previous === images.length - 1 ? 0 : previous + 1
    );
  }

  return (
    <div className="space-y-4">
      {/* Image principale */}
      <div className="group relative overflow-hidden rounded-2xl bg-gray-100 shadow-sm">
        <img
          src={activeImage.url}
          alt={activeImage.alt || productName}
          className="block aspect-[4/5] w-full object-cover"
        />

        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={showPrevious}
              aria-label="Image précédente"
              className="absolute left-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-xl shadow-md transition hover:bg-white sm:left-3"
            >
              ‹
            </button>

            <button
              type="button"
              onClick={showNext}
              aria-label="Image suivante"
              className="absolute right-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-xl shadow-md transition hover:bg-white sm:right-3"
            >
              ›
            </button>
          </>
        )}

        <span className="absolute bottom-3 right-3 rounded-full bg-black/60 px-3 py-1 text-xs text-white">
          {activeIndex + 1} / {images.length}
        </span>
      </div>

      {/* Miniatures */}
      {images.length > 1 && (
        <div className="flex gap-3 overflow-x-auto pb-2">
          {images.map((image, index) => (
            <button
              key={image.id}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`Afficher l'image ${index + 1}`}
              aria-pressed={activeIndex === index}
              className={`h-24 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition sm:h-24 sm:w-20 ${
                activeIndex === index
                  ? "border-rose-600"
                  : "border-transparent hover:border-gray-300"
              }`}
            >
              <img
                src={image.url}
                alt={image.alt || `${productName} - image ${index + 1}`}
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
