"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import posthog from "posthog-js";
import { FormProvider, useForm } from "react-hook-form";
import { PakpushSpinner } from "@/components/brand/pakpush-spinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ApplyAiField } from "@/features/apply-ai/components/apply-ai-field";
import { ApplyAiSection } from "@/features/apply-ai/components/apply-ai-section";
import { APPLY_AI_COPY } from "@/features/apply-ai/constants";
import { useCreateApplyCv } from "@/hooks/apply-ai/use-create-apply-cv";
import {
  APPLY_JOB_FORM_DEFAULTS,
  applyJobFormSchema,
  type ApplyJobFormValues,
} from "@/schemas/apply-ai/job.schema";
import type { ApplyCvPdfResult } from "@/schemas/apply-ai/tailored-cv.schema";

export function ApplyAiNewJobForm({
  onCreated,
}: {
  onCreated: (file: ApplyCvPdfResult) => void;
}) {
  const createCv = useCreateApplyCv();
  const form = useForm<ApplyJobFormValues>({
    resolver: zodResolver(applyJobFormSchema),
    defaultValues: APPLY_JOB_FORM_DEFAULTS,
  });

  const onSubmit = form.handleSubmit(async (values) => {
    form.clearErrors("root");

    try {
      const file = await createCv.mutateAsync(values);
      posthog.capture("apply_cv_created");
      onCreated(file);
    } catch (error) {
      form.setError("root", {
        message:
          error instanceof Error ? error.message : APPLY_AI_COPY.createCvError,
      });
    }
  });

  const errors = form.formState.errors;
  const isSubmitting = form.formState.isSubmitting || createCv.isPending;
  const rootError = errors.root?.message;

  return (
    <FormProvider {...form}>
      <form className="space-y-6" onSubmit={onSubmit} noValidate>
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
              <Input id="title" disabled={isSubmitting} {...form.register("title")} />
            </ApplyAiField>
            <ApplyAiField
              label={APPLY_AI_COPY.jobCompanyLabel}
              htmlFor="company"
              error={errors.company?.message}
            >
              <Input id="company" disabled={isSubmitting} {...form.register("company")} />
            </ApplyAiField>
          </div>
          <ApplyAiField
            label={APPLY_AI_COPY.jobDescriptionLabel}
            htmlFor="description"
            hint={APPLY_AI_COPY.jobDescriptionHint}
            error={errors.description?.message}
          >
            <Textarea
              id="description"
              rows={12}
              disabled={isSubmitting}
              {...form.register("description")}
            />
          </ApplyAiField>
        </ApplyAiSection>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p
            className={
              rootError
                ? "min-h-5 text-sm text-red-600 dark:text-red-400"
                : "min-h-5 text-sm text-muted "
            }
          >
            {rootError ?? null}
          </p>
          <Button type="submit" disabled={isSubmitting}>
            <span className="inline-flex items-center gap-2">
              {isSubmitting ? <PakpushSpinner /> : null}
              {isSubmitting ? APPLY_AI_COPY.creatingCv : APPLY_AI_COPY.createCv}
            </span>
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}
