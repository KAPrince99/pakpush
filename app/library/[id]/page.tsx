import { LibraryGenerationDetail } from "@/features/library/components/library-generation-detail";

export default async function LibraryGenerationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <LibraryGenerationDetail generationId={id} />;
}
