"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { ProfileCertificationsFields } from "@/features/apply-ai/components/profile-certifications-fields";
import { ProfileEducationFields } from "@/features/apply-ai/components/profile-education-fields";
import { ProfileExperienceFields } from "@/features/apply-ai/components/profile-experience-fields";
import { ProfilePersonalFields } from "@/features/apply-ai/components/profile-personal-fields";
import { ProfileProjectsFields } from "@/features/apply-ai/components/profile-projects-fields";
import { ProfileResumePdfUpload } from "@/features/apply-ai/components/profile-resume-pdf-upload";
import { ProfileSkillsFields } from "@/features/apply-ai/components/profile-skills-fields";
import { APPLY_AI_COPY } from "@/features/apply-ai/constants";
import { useSaveApplyProfile } from "@/hooks/apply-ai/use-save-apply-profile";
import {
  applyResumeFormSchema,
  type ApplyResumeFormValues,
} from "@/schemas/apply-ai/profile.schema";

export function ApplyAiProfileForm({
  defaultValues,
}: {
  defaultValues: ApplyResumeFormValues;
}) {
  const saveProfile = useSaveApplyProfile();
  const form = useForm<ApplyResumeFormValues>({
    resolver: zodResolver(applyResumeFormSchema),
    defaultValues,
  });

  const onSubmit = form.handleSubmit(async (values) => {
    form.clearErrors("root");

    try {
      await saveProfile.mutateAsync(values);
    } catch (error) {
      form.setError("root", {
        message:
          error instanceof Error ? error.message : "Unable to save your resume.",
      });
    }
  });

  const isSubmitting = form.formState.isSubmitting || saveProfile.isPending;
  const rootError = form.formState.errors.root?.message;

  function applyParsedResume(values: ApplyResumeFormValues) {
    form.reset(values);
    form.clearErrors();
    saveProfile.reset();
  }

  return (
    <FormProvider {...form}>
      <div className="space-y-6">
        <ProfileResumePdfUpload
          disabled={isSubmitting}
          onParsed={applyParsedResume}
        />
        <form className="space-y-6" onSubmit={onSubmit} noValidate>
          <ProfilePersonalFields />
          <ProfileSkillsFields />
          <ProfileExperienceFields />
          <ProfileProjectsFields />
          <ProfileEducationFields />
          <ProfileCertificationsFields />

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p
              className={
                rootError
                  ? "min-h-5 text-sm text-red-600 dark:text-red-400"
                  : "min-h-5 text-sm text-zinc-600 dark:text-zinc-400"
              }
            >
              {saveProfile.isSuccess && !rootError && !isSubmitting
                ? APPLY_AI_COPY.saved
                : rootError
                  ? rootError
                  : null}
            </p>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? APPLY_AI_COPY.saving : APPLY_AI_COPY.save}
            </Button>
          </div>
        </form>
      </div>
    </FormProvider>
  );
}
