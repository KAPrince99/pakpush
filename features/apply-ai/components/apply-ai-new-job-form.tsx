"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ApplyAiField } from "@/features/apply-ai/components/apply-ai-field";
import { ApplyAiSection } from "@/features/apply-ai/components/apply-ai-section";
import { APPLY_AI_COPY } from "@/features/apply-ai/constants";
import {
  APPLY_JOB_FORM_DEFAULTS,
  applyJobFormSchema,
  type ApplyJobFormValues,
} from "@/schemas/apply-ai/job.schema";

export function ApplyAiNewJobForm() {
  const form = useForm<ApplyJobFormValues>({
    resolver: zodResolver(applyJobFormSchema),
    defaultValues: APPLY_JOB_FORM_DEFAULTS,
  });

  const errors = form.formState.errors;

  return (
    <FormProvider {...form}>
      <form className="space-y-6" onSubmit={(event) => event.preventDefault()} noValidate>
        <ApplyAiSection
          title={APPLY_AI_COPY.jobSectionTitle}
          description={APPLY_AI_COPY.jobSectionDescription}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <ApplyAiField
              label={APPLY_AI_COPY.jobTitleLabel}
              htmlFor="title"
              error={errors.title?.message}
            >
              <Input id="title" {...form.register("title")} />
            </ApplyAiField>
            <ApplyAiField
              label={APPLY_AI_COPY.jobCompanyLabel}
              htmlFor="company"
              error={errors.company?.message}
            >
              <Input id="company" {...form.register("company")} />
            </ApplyAiField>
          </div>
          <ApplyAiField
            label={APPLY_AI_COPY.jobDescriptionLabel}
            htmlFor="description"
            hint={APPLY_AI_COPY.jobDescriptionHint}
            error={errors.description?.message}
          >
            <Textarea id="description" rows={12} {...form.register("description")} />
          </ApplyAiField>
        </ApplyAiSection>
      </form>
    </FormProvider>
  );
}
