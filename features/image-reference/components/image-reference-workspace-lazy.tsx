"use client";

import dynamic from "next/dynamic";
import { StudioWorkspaceSkeleton } from "@/features/studio-shell/components/studio-workspace-skeleton";

export const ImageReferenceWorkspaceLazy = dynamic(
  () =>
    import("@/features/image-reference/components/image-reference-workspace").then(
      (mod) => mod.ImageReferenceWorkspace,
    ),
  {
    ssr: false,
    loading: () => <StudioWorkspaceSkeleton />,
  },
);
