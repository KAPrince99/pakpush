"use client";

import dynamic from "next/dynamic";
import { StudioWorkspaceSkeleton } from "@/features/studio-shell/components/studio-workspace-skeleton";

export const OnModelWorkspaceLazy = dynamic(
  () =>
    import("@/features/on-model/components/on-model-workspace").then(
      (mod) => mod.OnModelWorkspace,
    ),
  {
    ssr: false,
    loading: () => <StudioWorkspaceSkeleton />,
  },
);
