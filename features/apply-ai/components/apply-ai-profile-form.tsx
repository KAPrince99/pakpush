"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { ProfileCertificationsFields } from "@/features/apply-ai/components/profile-certifications-fields";
import { ProfileEducationFields } from "@/features/apply-ai/components/profile-education-fields";
import { ProfileExperienceFields } from "@/features/apply-ai/components/profile-experience-fields";
import { ProfilePersonalFields } from "@/features/apply-ai/components/profile-personal-fields";
import { ProfileProjectsFields } from "@/features/apply-ai/components/profile-projects-fields";
import { ProfileSkillsFields } from "@/features/apply-ai/components/profile-skills-fields";
import { ProfileSourceCvFields } from "@/features/apply-ai/components/profile-source-cv-fields";
import { APPLY_AI_COPY } from "@/features/apply-ai/constants";
import { toApplyProfileFormValues } from "@/features/apply-ai/to-form-values";
import { useSaveApplyProfile } from "@/hooks/apply-ai/use-save-apply-profile";
import {
  applyProfileFormSchema,
  type ApplyProfileFormValues,
} from "@/schemas/apply-ai/profile.schema";

export function ApplyAiProfileForm({
  defaultValues,
}: {
  defaultValues: ApplyProfileFormValues;
}) {
  const saveProfile = useSaveApplyProfile();
  const form = useForm<ApplyProfileFormValues>({
    resolver: zodResolver(applyProfileFormSchema),
    defaultValues,
  });

  const onSubmit = form.handleSubmit(async (values) => {
    form.clearErrors("root");

    try {
      const saved = await saveProfile.mutateAsync(values);
      form.reset(
        toApplyProfileFormValues(saved, {
          fullName: saved.full_name,
          email: saved.email ?? values.email,
        }),
      );
    } catch (error) {
      form.setError("root", {
        message:
          error instanceof Error
            ? error.message
            : "Unable to save your profile.",
      });
    }
  });

  const isSubmitting = form.formState.isSubmitting || saveProfile.isPending;
  const rootError = form.formState.errors.root?.message;
  const showSaved = saveProfile.isSuccess && !form.formState.isDirty;

  return (
    <FormProvider {...form}>
      <form className="space-y-6" onSubmit={onSubmit} noValidate>
        <ProfilePersonalFields />
        <ProfileSkillsFields />
        <ProfileExperienceFields />
        <ProfileProjectsFields />
        <ProfileEducationFields />
        <ProfileCertificationsFields />
        <ProfileSourceCvFields />

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-h-5 text-sm">
            {rootError ? (
              <p className="text-red-600 dark:text-red-400">{rootError}</p>
            ) : null}
            {showSaved ? (
              <p className="text-zinc-600 dark:text-zinc-400">
                {APPLY_AI_COPY.saved}
              </p>
            ) : null}
          </div>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? APPLY_AI_COPY.saving : APPLY_AI_COPY.save}
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}
