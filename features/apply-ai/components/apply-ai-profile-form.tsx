"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import posthog from "posthog-js";
import { FormProvider, useForm } from "react-hook-form";
import { PakpushSpinner } from "@/components/brand/pakpush-spinner";
import { Button } from "@/components/ui/button";
import { ProfileCertificationsFields } from "@/features/apply-ai/components/profile-certifications-fields";
import { ProfileEducationFields } from "@/features/apply-ai/components/profile-education-fields";
import { ProfileExperienceFields } from "@/features/apply-ai/components/profile-experience-fields";
import { ProfilePersonalFields } from "@/features/apply-ai/components/profile-personal-fields";
import { ProfileProjectsFields } from "@/features/apply-ai/components/profile-projects-fields";
import { ProfileResumePdfUpload } from "@/features/apply-ai/components/profile-resume-pdf-upload";
import { ProfileSkillsFields } from "@/features/apply-ai/components/profile-skills-fields";
import { APPLY_AI_COPY } from "@/features/apply-ai/constants";
import { downloadPdfFile } from "@/features/apply-ai/download-pdf";
import { toApplyResumeFormValues } from "@/features/apply-ai/to-form-values";
import { useDownloadApplyProfilePdf } from "@/hooks/apply-ai/use-download-apply-profile-pdf";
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
  const downloadProfilePdf = useDownloadApplyProfilePdf();
  const form = useForm<ApplyResumeFormValues>({
    resolver: zodResolver(applyResumeFormSchema),
    defaultValues,
  });

  const onSubmit = form.handleSubmit(async (values) => {
    form.clearErrors("root");

    try {
      await saveProfile.mutateAsync(values);
      posthog.capture("apply_profile_saved");
    } catch (error) {
      form.setError("root", {
        message:
          error instanceof Error ? error.message : "Unable to save your resume.",
      });
    }
  });

  const isBusy =
    form.formState.isSubmitting ||
    saveProfile.isPending ||
    downloadProfilePdf.isPending;
  const rootError = form.formState.errors.root?.message;

  async function onDownloadPdf() {
    form.clearErrors("root");
    const valid = await form.trigger();

    if (!valid) {
      form.setError("root", {
        message: "Fix the highlighted fields, then download.",
      });
      return;
    }

    try {
      const file = await downloadProfilePdf.mutateAsync(form.getValues());
      form.reset(
        toApplyResumeFormValues(file.resume, {
          fullName: file.resume.fullName,
          email: file.resume.email,
        }),
      );
      downloadPdfFile(file.pdfBase64, file.fileName);
      posthog.capture("apply_profile_pdf_downloaded");
    } catch (error) {
      form.setError("root", {
        message:
          error instanceof Error ? error.message : APPLY_AI_COPY.downloadPdfError,
      });
    }
  }

  function applyParsedResume(values: ApplyResumeFormValues) {
    form.reset(values);
    form.clearErrors();
    saveProfile.reset();
  }

  return (
    <FormProvider {...form}>
      <div className="space-y-6">
        <ProfileResumePdfUpload
          disabled={isBusy}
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
                  : "min-h-5 text-sm text-muted "
              }
            >
              {saveProfile.isSuccess &&
              !downloadProfilePdf.isPending &&
              !rootError &&
              !isBusy
                ? APPLY_AI_COPY.saved
                : rootError
                  ? rootError
                  : null}
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button
                type="button"
                variant="secondary"
                disabled={isBusy}
                onClick={onDownloadPdf}
              >
                <span className="inline-flex items-center gap-2">
                  {downloadProfilePdf.isPending ? (
                    <PakpushSpinner tone="onSurface" />
                  ) : null}
                  {downloadProfilePdf.isPending
                    ? APPLY_AI_COPY.downloadingPdf
                    : APPLY_AI_COPY.downloadPdf}
                </span>
              </Button>
              <Button type="submit" disabled={isBusy}>
                <span className="inline-flex items-center gap-2">
                  {saveProfile.isPending ? <PakpushSpinner /> : null}
                  {saveProfile.isPending
                    ? APPLY_AI_COPY.saving
                    : APPLY_AI_COPY.save}
                </span>
              </Button>
            </div>
          </div>
        </form>
      </div>
    </FormProvider>
  );
}
