"use client";

import { useAuth } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import { FLAT_LAY_POLL_INTERVAL_MS } from "@/features/flat-lay/constants";
import { isGenerationActive } from "@/features/generations/utils";
import { flatLayGenerationKeys } from "@/lib/query/keys";
import { listFlatLayGenerationsByBatchQuery } from "@/server/queries/flat-lay-generations/list-flat-lay-generations-by-batch";

export function useFlatLayGenerationsByBatch(batchId: string | null) {
  const { isLoaded, isSignedIn } = useAuth();

  return useQuery({
    queryKey: flatLayGenerationKeys.batch(batchId ?? "none"),
    queryFn: () => listFlatLayGenerationsByBatchQuery(batchId!),
    enabled: isLoaded && isSignedIn && batchId !== null,
    staleTime: Infinity,
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
    refetchInterval: (query) => {
      const siblings = query.state.data ?? [];
      const anyActive = siblings.some(
        (generation) =>
          generation.status && isGenerationActive(generation.status),
      );

      return anyActive ? FLAT_LAY_POLL_INTERVAL_MS : false;
    },
  });
}
