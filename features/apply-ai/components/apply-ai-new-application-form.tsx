"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ApplyAiField } from "@/features/apply-ai/components/apply-ai-field";
import { APPLY_AI_COPY } from "@/features/apply-ai/constants";
import { applyAiApplicationPath } from "@/features/auth/constants";
import { useCreateApplyApplication } from "@/hooks/apply-ai/use-create-apply-application";
import {
  createApplyApplicationSchema,
  type CreateApplyApplicationInput,
} from "@/schemas/apply-ai/job.schema";

const EMPTY_JOB: CreateApplyApplicationInput = {
  title: "",
  company: "",
  location: "",
  url: "",
  description: "",
};

export function ApplyAiNewApplicationForm() {
  const router = useRouter();
  const createApplication = useCreateApplyApplication();
  const form = useForm<CreateApplyApplicationInput>({
    resolver: zodResolver(createApplyApplicationSchema),
    defaultValues: EMPTY_JOB,
  });

  const onSubmit = form.handleSubmit(async (values) => {
    form.clearErrors("root");

    try {
      const workspace = await createApplication.mutateAsync(values);
      router.push(applyAiApplicationPath(workspace.id));
    } catch (error) {
      form.setError("root", {
        message:
          error instanceof Error
            ? error.message
            : "Unable to analyze this job.",
      });
    }
  });

  const isSubmitting =
    form.formState.isSubmitting || createApplication.isPending;
  const rootError = form.formState.errors.root?.message;

  return (
    <form className="space-y-5" onSubmit={onSubmit} noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <ApplyAiField
          label="Job title"
          htmlFor="title"
          error={form.formState.errors.title?.message}
        >
          <Input id="title" {...form.register("title")} />
        </ApplyAiField>
        <ApplyAiField
          label="Company"
          htmlFor="company"
          error={form.formState.errors.company?.message}
        >
          <Input id="company" {...form.register("company")} />
        </ApplyAiField>
        <ApplyAiField
          label="Location"
          htmlFor="location"
          error={form.formState.errors.location?.message}
        >
          <Input id="location" placeholder="Optional" {...form.register("location")} />
        </ApplyAiField>
        <ApplyAiField
          label="Posting URL"
          htmlFor="url"
          error={form.formState.errors.url?.message}
        >
          <Input
            id="url"
            type="url"
            placeholder="https://"
            {...form.register("url")}
          />
        </ApplyAiField>
      </div>
      <ApplyAiField
        label="Job description"
        htmlFor="description"
        hint="Paste the posting text. ApplyAI will extract requirements from this only."
        error={form.formState.errors.description?.message}
      >
        <Textarea
          id="description"
          rows={14}
          {...form.register("description")}
        />
      </ApplyAiField>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p
          className={
            rootError
              ? "min-h-5 text-sm text-red-600 dark:text-red-400"
              : "min-h-5 text-sm text-zinc-600 dark:text-zinc-400"
          }
        >
          {isSubmitting
            ? APPLY_AI_COPY.analyzing
            : rootError
              ? rootError
              : null}
        </p>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? APPLY_AI_COPY.analyzing : APPLY_AI_COPY.newApplication}
        </Button>
      </div>
    </form>
  );
}
