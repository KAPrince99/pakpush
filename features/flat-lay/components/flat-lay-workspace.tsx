"use client";

import { FlatLayControls } from "@/features/flat-lay/components/flat-lay-controls";
import { FlatLayResultsCanvas } from "@/features/flat-lay/components/flat-lay-results-canvas";
import { FlatLaySessionItems } from "@/features/flat-lay/components/flat-lay-session-items";
import { FlatLayStudioToolbar } from "@/features/flat-lay/components/flat-lay-studio-toolbar";
import { StudioShell } from "@/features/studio-shell/components/studio-shell";

export function FlatLayWorkspace() {
  return (
    <StudioShell
      toolbar={<FlatLayStudioToolbar />}
      left={<FlatLaySessionItems />}
      center={<FlatLayResultsCanvas />}
      editor={<FlatLayControls />}
    />
  );
}
