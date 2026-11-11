"use client";

import { create } from "zustand";
import type { StudioOnboardingKey } from "@/types/studio-onboarding";

type TourReplayState = {
  tokens: Partial<Record<StudioOnboardingKey, number>>;
  requestReplay: (studioKey: StudioOnboardingKey) => void;
};

export const useTourReplayStore = create<TourReplayState>((set) => ({
  tokens: {},
  requestReplay: (studioKey) =>
    set((state) => ({
      tokens: {
        ...state.tokens,
        [studioKey]: (state.tokens[studioKey] ?? 0) + 1,
      },
    })),
}));
