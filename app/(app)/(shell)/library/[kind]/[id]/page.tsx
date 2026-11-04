import { notFound } from "next/navigation";
import { LibraryGenerationDetail } from "@/features/library/components/library-generation-detail";
import { LIBRARY_ITEM_KINDS } from "@/features/library/constants";
import { libraryItemKindSchema } from "@/schemas/library/library-item.schema";
import { getLibraryItemQuery } from "@/server/queries/library/get-library-item";
import type { LibraryItem, LibraryItemKind } from "@/features/library/types";

const LIBRARY_ITEM_KIND_SET = new Set<LibraryItemKind>(LIBRARY_ITEM_KINDS);

function isLibraryItemKind(value: string): value is LibraryItemKind {
  return LIBRARY_ITEM_KIND_SET.has(value as LibraryItemKind);
}

export default async function LibraryItemPage({
  params,
}: {
  params: Promise<{ kind: string; id: string }>;
}) {
  const { kind, id } = await params;

  if (!isLibraryItemKind(kind) || !libraryItemKindSchema.safeParse(kind).success) {
    notFound();
  }

  let initialItem: LibraryItem;

  try {
    initialItem = await getLibraryItemQuery(kind, id);
  } catch {
    notFound();
  }

  return (
    <LibraryGenerationDetail
      kind={kind}
      generationId={id}
      initialItem={initialItem}
    />
  );
}
