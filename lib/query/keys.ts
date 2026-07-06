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
