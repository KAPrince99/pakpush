"use client";

import dynamic from "next/dynamic";
import { StudioWorkspaceSkeleton } from "@/features/studio-shell/components/studio-workspace-skeleton";

export const FlatLayWorkspaceLazy = dynamic(
  () =>
    import("@/features/flat-lay/components/flat-lay-workspace").then(
      (mod) => mod.FlatLayWorkspace,
    ),
  {
    ssr: false,
    loading: () => <StudioWorkspaceSkeleton />,
  },
);
