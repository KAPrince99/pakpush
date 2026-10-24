import { LibraryGenerationDetail } from "@/features/library/components/library-generation-detail";
import type { LibraryItemKind } from "@/features/library/types";
import { notFound } from "next/navigation";

const KIND_MAP: Record<string, LibraryItemKind> = {
  "try-on": "try-on",
  model: "model",
  reference: "reference",
  campaign: "campaign",
  "image-reference": "image-reference",
  outfit: "image-reference",
};

export default async function LibraryItemPage({
  params,
}: {
  params: Promise<{ kind: string; id: string }>;
}) {
  const { kind: kindParam, id } = await params;
  const kind = KIND_MAP[kindParam];

  if (!kind) {
    notFound();
  }

  return <LibraryGenerationDetail kind={kind} generationId={id} />;
}
