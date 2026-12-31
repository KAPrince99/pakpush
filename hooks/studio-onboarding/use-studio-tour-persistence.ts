"use client";

import { useAuth } from "@clerk/nextjs";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo, useRef } from "react";
import { getStudioOnboardingAction } from "@/actions/studio-onboarding/get-studio-onboarding";
import { resetStudioOnboardingAction } from "@/actions/studio-onboarding/reset-studio-onboarding";
import { upsertStudioOnboardingAction } from "@/actions/studio-onboarding/upsert-studio-onboarding";
import { STUDIO_TOUR_LEGACY_STORAGE_KEYS } from "@/features/studio-tour/studio-keys";
import {
  clearLegacyTourDismissed,
  readLegacyTourDismissed,
  writeLegacyTourDismissed,
  type TourDismissStatus,
  type TourStorage,
} from "@/features/studio-tour/storage";
import { studioOnboardingKeys } from "@/lib/query/keys";
import type {
  StudioOnboardingKey,
  StudioOnboardingState,
} from "@/types/studio-onboarding";

function isTerminalStatus(status: StudioOnboardingState["status"] | undefined) {
  return status === "skipped" || status === "completed";
}

export function useStudioTourPersistence(studioKey: StudioOnboardingKey) {
  const { isLoaded, isSignedIn } = useAuth();
  const queryClient = useQueryClient();
  const legacyKey = STUDIO_TOUR_LEGACY_STORAGE_KEYS[studioKey];
  const queryEnabled = isLoaded && Boolean(isSignedIn);

  const query = useQuery({
    queryKey: studioOnboardingKeys.studio(studioKey),
    enabled: queryEnabled,
    staleTime: Infinity,
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
    queryFn: async (): Promise<StudioOnboardingState> => {
      const result = await getStudioOnboardingAction(studioKey);

      if (!result.success) {
        throw new Error(result.error.message);
      }

      const state = result.data;

      if (
        !isTerminalStatus(state.status) &&
        readLegacyTourDismissed(legacyKey)
      ) {
        const migrated = await upsertStudioOnboardingAction({
          studioKey,
          status: "completed",
        });

        if (migrated.success) {
          clearLegacyTourDismissed(legacyKey);
          return migrated.data;
        }
      }

      return state;
    },
  });

  const dismissMutation = useMutation({
    mutationFn: async (status: TourDismissStatus) => {
      const result = await upsertStudioOnboardingAction({ studioKey, status });

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(studioOnboardingKeys.studio(studioKey), data);
      writeLegacyTourDismissed(legacyKey);
      void queryClient.invalidateQueries({
        queryKey: studioOnboardingKeys.studio(studioKey),
      });
    },
  });

  const resetMutation = useMutation({
    mutationFn: async () => {
      const result = await resetStudioOnboardingAction({ studioKey });

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(studioOnboardingKeys.studio(studioKey), data);
      clearLegacyTourDismissed(legacyKey);
      void queryClient.invalidateQueries({
        queryKey: studioOnboardingKeys.studio(studioKey),
      });
    },
  });

  const statusRef = useRef(query.data?.status);
  statusRef.current = query.data?.status;

  const storage = useMemo<TourStorage>(
    () => ({
      isDismissed: () => isTerminalStatus(statusRef.current),
      dismiss: (status) => {
        const now = new Date().toISOString();
        queryClient.setQueryData(
          studioOnboardingKeys.studio(studioKey),
          (current: StudioOnboardingState | undefined): StudioOnboardingState => ({
            studioKey,
            status,
            completedAt: now,
            updatedAt: now,
          }),
        );
        statusRef.current = status;
        writeLegacyTourDismissed(legacyKey);
        dismissMutation.mutate(status);
      },
    }),
    [dismissMutation, legacyKey, queryClient, studioKey],
  );

  const resetForReplay = useCallback(async () => {
    const data = await resetMutation.mutateAsync();
    statusRef.current = data.status;
    return data;
  }, [resetMutation]);

  const ready =
    isLoaded &&
    (!isSignedIn || query.isSuccess || query.isError);

  const enabled = Boolean(isSignedIn) && ready && query.isSuccess;

  return {
    storage,
    enabled,
    ready,
    isSignedIn: Boolean(isSignedIn),
    status: query.data?.status ?? "not_started",
    resetForReplay,
  };
}
