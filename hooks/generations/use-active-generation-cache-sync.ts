"use client";

import { useAuth } from "@clerk/nextjs";
import { useAgentChatStore } from "@/features/apps/store/agent-chat-store";
import { useCampaignStore } from "@/features/campaign/store/campaign-store";
import { isGenerationActive } from "@/features/generations/utils";
import { useFlatLayStore } from "@/features/flat-lay/store/flat-lay-store";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import { useModelGenerationStore } from "@/features/model-generation/store/model-generation-store";
import { useOnModelStore } from "@/features/on-model/store/on-model-store";
import { useReferenceStore } from "@/features/reference/store/reference-store";
import { useStudioStore } from "@/features/studio/store/studio-store";
import { useVirtualTryOnStore } from "@/features/virtual-try-on/store/virtual-try-on-store";
import { useAgentConversation } from "@/hooks/apps/use-agent-conversation";
import { useCampaignGeneration } from "@/hooks/campaign-generations/use-campaign-generation";
import { useFlatLayGeneration } from "@/hooks/flat-lay-generations/use-flat-lay-generation";
import { useFlatLayGenerationsByBatch } from "@/hooks/flat-lay-generations/use-flat-lay-generations-by-batch";
import { useGeneration } from "@/hooks/generations/use-generation";
import { useImageReferenceGeneration } from "@/hooks/image-reference-generations/use-image-reference-generation";
import { useInvalidateLibraryOnSettle } from "@/hooks/library/use-invalidate-library-on-settle";
import { useModelGeneration } from "@/hooks/model-generations/use-model-generation";
import { useOnModelGeneration } from "@/hooks/on-model-generations/use-on-model-generation";
import { useReferenceGeneration } from "@/hooks/reference-generations/use-reference-generation";
import { useInvalidateUsageOnSettle } from "@/hooks/usage/use-invalidate-usage-on-settle";
import { useVirtualTryOnGeneration } from "@/hooks/virtual-try-on-generations/use-virtual-try-on-generation";
import type { GenerationStatus } from "@/types/generation";

function useSettleCaches(
  generationId: string | null | undefined,
  status: GenerationStatus | null | undefined,
) {
  useInvalidateUsageOnSettle(generationId, status);
  useInvalidateLibraryOnSettle(generationId, status);
}

/**
 * Keep polling in-flight jobs after the studio or Push chat unmounts, then
 * refresh Library and usage when those jobs finish.
 */
export function useActiveGenerationCacheSync() {
  const { isSignedIn } = useAuth();
  const signedIn = Boolean(isSignedIn);
  const conversationId = useAgentChatStore((state) => state.conversationId);
  const conversationQuery = useAgentConversation(
    signedIn ? conversationId : null,
  );
  const agentJobId = conversationQuery.data?.jobId ?? null;

  const tryOnId = useStudioStore((state) => state.activeGenerationId);
  const onModelId = useOnModelStore((state) => state.activeGenerationId);
  const imageReferenceId = useImageReferenceStore(
    (state) => state.activeGenerationId,
  );
  const virtualTryOnId = useVirtualTryOnStore(
    (state) => state.activeGenerationId,
  );
  const flatLayId = useFlatLayStore((state) => state.activeGenerationId);
  const flatLayBatchId = useFlatLayStore((state) => state.activeBatchId);
  const modelId = useModelGenerationStore((state) => state.activeGenerationId);
  const referenceId = useReferenceStore((state) => state.activeGenerationId);
  const campaignId = useCampaignStore((state) => state.activeGenerationId);

  const tryOn = useGeneration(signedIn ? tryOnId : null);
  const studioOnModel = useOnModelGeneration(signedIn ? onModelId : null);
  const agentOnModel = useOnModelGeneration(signedIn ? agentJobId : null);
  const imageReference = useImageReferenceGeneration(
    signedIn ? imageReferenceId : null,
  );
  const virtualTryOn = useVirtualTryOnGeneration(
    signedIn ? virtualTryOnId : null,
  );
  const flatLay = useFlatLayGeneration(signedIn ? flatLayId : null);
  const flatLayBatch = useFlatLayGenerationsByBatch(
    signedIn ? flatLayBatchId : null,
  );
  const model = useModelGeneration(signedIn ? modelId : null);
  const reference = useReferenceGeneration(signedIn ? referenceId : null);
  const campaign = useCampaignGeneration(signedIn ? campaignId : null);

  const siblings = flatLayBatch.data ?? [];
  const batchActive = siblings.some(
    (generation) =>
      generation.status && isGenerationActive(generation.status),
  );
  const batchFailed = siblings.some(
    (generation) => generation.status === "failed",
  );
  const batchCompleted = siblings.some(
    (generation) => generation.status === "completed",
  );
  const flatLayStatus = flatLayBatchId
    ? batchActive
      ? "processing"
      : batchFailed && !batchCompleted
        ? "failed"
        : batchCompleted
          ? "completed"
          : flatLay.data?.status
    : flatLay.data?.status;

  useSettleCaches(tryOnId, tryOn.data?.status);
  useSettleCaches(onModelId, studioOnModel.data?.status);
  useSettleCaches(agentJobId, agentOnModel.data?.status);
  useSettleCaches(imageReferenceId, imageReference.data?.status);
  useSettleCaches(virtualTryOnId, virtualTryOn.data?.status);
  useSettleCaches(flatLayBatchId ?? flatLayId, flatLayStatus);
  useSettleCaches(modelId, model.data?.status);
  useSettleCaches(referenceId, reference.data?.status);
  useSettleCaches(campaignId, campaign.data?.status);
}
