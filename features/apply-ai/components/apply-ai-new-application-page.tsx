"use client";

import { ApplyAiNewApplicationForm } from "@/features/apply-ai/components/apply-ai-new-application-form";
import { ApplyAiShell } from "@/features/apply-ai/components/apply-ai-shell";
import { APPLY_AI_COPY } from "@/features/apply-ai/constants";

export function ApplyAiNewApplicationPage() {
  return (
    <ApplyAiShell
      title={APPLY_AI_COPY.newApplicationTitle}
      description={APPLY_AI_COPY.newApplicationDescription}
    >
      <ApplyAiNewApplicationForm />
    </ApplyAiShell>
  );
}
