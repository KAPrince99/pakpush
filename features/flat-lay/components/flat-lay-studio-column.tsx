"use client";

import { FlatLayResultViews } from "@/features/flat-lay/components/flat-lay-result-views";
import { FlatLaySessionItems } from "@/features/flat-lay/components/flat-lay-session-items";
import { useFlatLayStudioGenerate } from "@/hooks/flat-lay-generations/use-flat-lay-studio-generate";

export function FlatLayStudioColumn() {
  const { showGeneratedViews } = useFlatLayStudioGenerate();

  if (showGeneratedViews) {
    return <FlatLayResultViews />;
  }

  return <FlatLaySessionItems />;
}
