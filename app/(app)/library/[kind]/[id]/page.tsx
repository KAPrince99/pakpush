import { notFound } from "next/navigation";
import { LibraryGenerationDetail } from "@/features/library/components/library-generation-detail";
import type { LibraryItemKind } from "@/features/library/types";

const LIBRARY_ITEM_KINDS = new Set<LibraryItemKind>([
  "try-on",
  "model",
  "reference",
  "campaign",
  "image-reference",
  "on-model",
  "flat-lay",
]);

function isLibraryItemKind(value: string): value is LibraryItemKind {
  return LIBRARY_ITEM_KINDS.has(value as LibraryItemKind);
}

export default async function LibraryItemPage({
  params,
}: {
  params: Promise<{ kind: string; id: string }>;
}) {
  const { kind, id } = await params;

  if (!isLibraryItemKind(kind)) {
    notFound();
  }

  return <LibraryGenerationDetail kind={kind} generationId={id} />;
}
