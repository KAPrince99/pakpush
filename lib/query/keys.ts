export const authKeys = {
  all: ["auth"] as const,
  session: () => [...authKeys.all, "session"] as const,
};

export const userKeys = {
  all: ["users"] as const,
  current: () => [...userKeys.all, "current"] as const,
  detail: (userId: string) => [...userKeys.all, "detail", userId] as const,
};

export const subscriptionKeys = {
  all: ["subscriptions"] as const,
  current: () => [...subscriptionKeys.all, "current"] as const,
  byUser: (userId: string) =>
    [...subscriptionKeys.all, "by-user", userId] as const,
};
