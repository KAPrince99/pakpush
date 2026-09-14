import { ApplyAiCvPage } from "@/features/apply-ai/components/apply-ai-cv-page";

export default async function ApplyAiCvRoutePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ApplyAiCvPage cvId={id} />;
}
