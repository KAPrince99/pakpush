import { notFound } from "next/navigation";
import { LibraryGenerationDetail } from "@/features/library/components/library-generation-detail";
import { LIBRARY_ITEM_KINDS } from "@/features/library/constants";
import { libraryItemKindSchema } from "@/schemas/library/library-item.schema";
import type { LibraryItemKind } from "@/features/library/types";

/** Keep a Library item in the tab until a Library write refreshes it. */
export const unstable_dynamicStaleTime = 31536000;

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

  return <LibraryGenerationDetail kind={kind} generationId={id} />;
}
