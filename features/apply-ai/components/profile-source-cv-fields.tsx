"use client";

import { useFormContext } from "react-hook-form";
import { Textarea } from "@/components/ui/textarea";
import { ApplyAiField } from "@/features/apply-ai/components/apply-ai-field";
import { ApplyAiSection } from "@/features/apply-ai/components/apply-ai-section";
import type { ApplyProfileFormValues } from "@/schemas/apply-ai/profile.schema";

export function ProfileSourceCvFields() {
  const {
    register,
    formState: { errors },
  } = useFormContext<ApplyProfileFormValues>();

  return (
    <ApplyAiSection
      title="Original CV text"
      description="Optional paste of your master CV. This is reference material, not generated content."
    >
      <ApplyAiField
        label="Pasted CV"
        htmlFor="sourceCvText"
        error={errors.sourceCvText?.message}
      >
        <Textarea
          id="sourceCvText"
          rows={8}
          {...register("sourceCvText")}
        />
      </ApplyAiField>
    </ApplyAiSection>
  );
}
