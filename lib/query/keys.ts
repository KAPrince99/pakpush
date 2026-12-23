export const authKeys = {
  all: ["auth"] as const,
  session: () => [...authKeys.all, "session"] as const,
};

export const userKeys = {
  all: ["users"] as const,
  current: () => [...userKeys.all, "current"] as const,
  detail: (userId: string) => [...userKeys.all, "detail", userId] as const,
};

export const generationKeys = {
  all: ["generations"] as const,
  list: () => [...generationKeys.all, "list"] as const,
  library: () => [...generationKeys.all, "library"] as const,
  detail: (generationId: string) =>
    [...generationKeys.all, "detail", generationId] as const,
};

export const modelGenerationKeys = {
  all: ["model-generations"] as const,
  detail: (generationId: string) =>
    [...modelGenerationKeys.all, "detail", generationId] as const,
};

export const referenceGenerationKeys = {
  all: ["reference-generations"] as const,
  detail: (generationId: string) =>
    [...referenceGenerationKeys.all, "detail", generationId] as const,
};

export const campaignGenerationKeys = {
  all: ["campaign-generations"] as const,
  detail: (generationId: string) =>
    [...campaignGenerationKeys.all, "detail", generationId] as const,
};

export const onModelGenerationKeys = {
  all: ["on-model-generations"] as const,
  detail: (generationId: string) =>
    [...onModelGenerationKeys.all, "detail", generationId] as const,
};

export const imageReferenceGenerationKeys = {
  all: ["image-reference-generations"] as const,
  detail: (generationId: string) =>
    [...imageReferenceGenerationKeys.all, "detail", generationId] as const,
};

export const virtualTryOnGenerationKeys = {
  all: ["virtual-try-on-generations"] as const,
  detail: (generationId: string) =>
    [...virtualTryOnGenerationKeys.all, "detail", generationId] as const,
};

export const flatLayGenerationKeys = {
  all: ["flat-lay-generations"] as const,
  detail: (generationId: string) =>
    [...flatLayGenerationKeys.all, "detail", generationId] as const,
  batch: (batchId: string) =>
    [...flatLayGenerationKeys.all, "batch", batchId] as const,
};

export type LibraryListQueryKeyFilters = {
  tool: string;
  q: string;
};

export const libraryKeys = {
  all: ["library"] as const,
  list: (filters?: LibraryListQueryKeyFilters) =>
    filters
      ? ([...libraryKeys.all, "list", filters] as const)
      : ([...libraryKeys.all, "list"] as const),
  detail: (kind: string, id: string) =>
    [...libraryKeys.all, "detail", kind, id] as const,
  projectGenerations: (kind: string, projectId: string) =>
    [...libraryKeys.all, "project-generations", kind, projectId] as const,
};

export const userModelKeys = {
  all: ["user-models"] as const,
  list: () => [...userModelKeys.all, "list"] as const,
};

export const brandKeys = {
  all: ["brand"] as const,
  settings: () => [...brandKeys.all, "settings"] as const,
};

export const studioOnboardingKeys = {
  all: ["studio-onboarding"] as const,
  studio: (studioKey: string) =>
    [...studioOnboardingKeys.all, "studio", studioKey] as const,
};

export const catalogKeys = {
  all: ["catalog"] as const,
  list: () => [...catalogKeys.all, "list"] as const,
};

export const usageKeys = {
  all: ["usage"] as const,
  summary: (period: string) => [...usageKeys.all, "summary", period] as const,
};

export const bufferKeys = {
  all: ["buffer"] as const,
  connection: () => [...bufferKeys.all, "connection"] as const,
  channels: () => [...bufferKeys.all, "channels"] as const,
  latestPublish: (imageKey: string) =>
    [...bufferKeys.all, "latest-publish", imageKey] as const,
  publishHistory: (channelId?: string | null) =>
    channelId
      ? ([...bufferKeys.all, "publish-history", channelId] as const)
      : ([...bufferKeys.all, "publish-history"] as const),
  studioImages: () => [...bufferKeys.all, "studio-images"] as const,
  prepareContentDrafts: () =>
    [...bufferKeys.all, "prepare-content-drafts"] as const,
  prepareContentDraft: (draftId: string) =>
    [...bufferKeys.all, "prepare-content-draft", draftId] as const,
};

export const agentChatKeys = {
  all: ["agent-chat"] as const,
  list: () => [...agentChatKeys.all, "list"] as const,
  detail: (conversationId: string) =>
    [...agentChatKeys.all, "detail", conversationId] as const,
};

export const applyAiKeys = {
  all: ["apply-ai"] as const,
  profile: () => [...applyAiKeys.all, "profile"] as const,
  cvs: () => [...applyAiKeys.all, "cvs"] as const,
  cv: (id: string) => [...applyAiKeys.all, "cv", id] as const,
};
