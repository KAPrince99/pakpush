"use client";

import { useFieldArray, useFormContext } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ApplyAiField } from "@/features/apply-ai/components/apply-ai-field";
import { ApplyAiSection } from "@/features/apply-ai/components/apply-ai-section";
import { createEmptyProject } from "@/features/apply-ai/empty-rows";
import type { ApplyProfileFormValues } from "@/schemas/apply-ai/profile.schema";

export function ProfileProjectsFields() {
  const {
    control,
    register,
    formState: { errors },
  } = useFormContext<ApplyProfileFormValues>();
  const { fields, append, remove } = useFieldArray({
    control,
    name: "projects",
    keyName: "_key",
  });

  return (
    <ApplyAiSection
      title="Projects"
      description="Personal or professional work that already exists in your history."
      action={
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => append(createEmptyProject())}
        >
          Add project
        </Button>
      }
    >
      {fields.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          No projects yet.
        </p>
      ) : (
        <div className="space-y-4">
          {fields.map((field, index) => (
            <div
              key={field._key}
              className="space-y-4 rounded-lg border border-zinc-100 p-4 dark:border-zinc-800"
            >
              <input type="hidden" {...register(`projects.${index}.id`)} />
              <div className="grid gap-4 sm:grid-cols-2">
                <ApplyAiField
                  label="Name"
                  htmlFor={`projects.${index}.name`}
                  error={errors.projects?.[index]?.name?.message}
                >
                  <Input
                    id={`projects.${index}.name`}
                    {...register(`projects.${index}.name`)}
                  />
                </ApplyAiField>
                <ApplyAiField
                  label="URL"
                  htmlFor={`projects.${index}.url`}
                  error={errors.projects?.[index]?.url?.message}
                >
                  <Input
                    id={`projects.${index}.url`}
                    type="url"
                    placeholder="https://"
                    {...register(`projects.${index}.url`)}
                  />
                </ApplyAiField>
              </div>
              <ApplyAiField
                label="Description"
                htmlFor={`projects.${index}.description`}
                error={errors.projects?.[index]?.description?.message}
              >
                <Textarea
                  id={`projects.${index}.description`}
                  rows={3}
                  {...register(`projects.${index}.description`)}
                />
              </ApplyAiField>
              <ApplyAiField
                label="Technologies"
                htmlFor={`projects.${index}.technologies`}
                hint="Comma-separated. Only tools you actually used."
                error={errors.projects?.[index]?.technologies?.message}
              >
                <Input
                  id={`projects.${index}.technologies`}
                  placeholder="Next.js, TypeScript, Supabase"
                  {...register(`projects.${index}.technologies`)}
                />
              </ApplyAiField>
              <ApplyAiField
                label="Highlights"
                htmlFor={`projects.${index}.bullets`}
                hint="One bullet per line."
                error={errors.projects?.[index]?.bullets?.message}
              >
                <Textarea
                  id={`projects.${index}.bullets`}
                  rows={3}
                  {...register(`projects.${index}.bullets`)}
                />
              </ApplyAiField>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => remove(index)}
              >
                Remove project
              </Button>
            </div>
          ))}
        </div>
      )}
    </ApplyAiSection>
  );
}
