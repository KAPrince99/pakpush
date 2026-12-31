"use client";

import { useQuery } from "@tanstack/react-query";
import { AppError, toSafeError } from "@/lib/errors";
import { userModelKeys } from "@/lib/query/keys";
import type { UserModel } from "@/types/user-model";

async function fetchUserModels(): Promise<UserModel[]> {
  const response = await fetch("/api/user-models");
  const payload = (await response.json()) as {
    data?: UserModel[];
    error?: { message?: string; code?: string };
  };

  if (!response.ok || !payload.data) {
    throw new AppError(
      payload.error?.message ?? "Unable to load models.",
      payload.error?.code === "UNAUTHORIZED" ? "UNAUTHORIZED" : "INTERNAL",
      response.status,
    );
  }

  return payload.data;
}

export function useUserModels() {
  return useQuery({
    queryKey: userModelKeys.list(),
    staleTime: Infinity,
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
    queryFn: async () => {
      try {
        return await fetchUserModels();
      } catch (error) {
        throw error instanceof AppError
          ? error
          : new AppError(toSafeError(error).message);
      }
    },
  });
}
