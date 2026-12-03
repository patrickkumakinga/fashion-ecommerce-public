
"use client";

import { deleteCategoryAction } from "./actions";

type Props = {
  categoryId: number;
  categoryName: string;
};

export default function DeleteCategoryButton({
  categoryId,
  categoryName,
}: Props) {
  return (
    <form
      action={deleteCategoryAction}
      onSubmit={(event) => {
        const confirmed = window.confirm(
          `Voulez-vous vraiment supprimer la catégorie "${categoryName}" ?`
        );

        if (!confirmed) {
          event.preventDefault();
        }
      }}
    >
      <input
        type="hidden"
        name="categoryId"
        value={categoryId}
      />

      <button
        type="submit"
        className="font-semibold text-red-600 hover:underline"
      >
        Supprimer
      </button>
    </form>
  );
}
