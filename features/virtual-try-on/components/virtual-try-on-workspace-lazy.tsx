"use client";

import dynamic from "next/dynamic";
import { StudioWorkspaceSkeleton } from "@/features/studio-shell/components/studio-workspace-skeleton";

export const VirtualTryOnWorkspaceLazy = dynamic(
  () =>
    import("@/features/virtual-try-on/components/virtual-try-on-workspace").then(
      (mod) => mod.VirtualTryOnWorkspace,
    ),
  {
    ssr: false,
    loading: () => <StudioWorkspaceSkeleton />,
  },
);
