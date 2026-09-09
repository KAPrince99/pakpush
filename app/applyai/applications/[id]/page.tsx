import { ApplyAiApplicationPage } from "@/features/apply-ai";

export const maxDuration = 60;

export default async function ApplyAiApplicationRoutePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ApplyAiApplicationPage applicationId={id} />;
}
