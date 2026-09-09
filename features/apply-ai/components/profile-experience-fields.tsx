"use client";

import { useFieldArray, useFormContext } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ApplyAiField } from "@/features/apply-ai/components/apply-ai-field";
import { ApplyAiSection } from "@/features/apply-ai/components/apply-ai-section";
import { createEmptyExperience } from "@/features/apply-ai/empty-rows";
import type { ApplyProfileFormValues } from "@/schemas/apply-ai/profile.schema";

export function ProfileExperienceFields() {
  const {
    control,
    register,
    watch,
    setValue,
    formState: { errors },
  } = useFormContext<ApplyProfileFormValues>();
  const { fields, append, remove } = useFieldArray({
    control,
    name: "experiences",
    keyName: "_key",
  });

  return (
    <ApplyAiSection
      title="Work experience"
      description="Dates and employers stay as you enter them. Later tailoring will not invent jobs."
      action={
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => append(createEmptyExperience())}
        >
          Add role
        </Button>
      }
    >
      {fields.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          No roles yet. Add the jobs you have actually held.
        </p>
      ) : (
        <div className="space-y-4">
          {fields.map((field, index) => {
            const isCurrent = watch(`experiences.${index}.isCurrent`);

            return (
              <div
                key={field._key}
                className="space-y-4 rounded-lg border border-zinc-100 p-4 dark:border-zinc-800"
              >
                <input type="hidden" {...register(`experiences.${index}.id`)} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <ApplyAiField
                    label="Company"
                    htmlFor={`experiences.${index}.company`}
                    error={errors.experiences?.[index]?.company?.message}
                  >
                    <Input
                      id={`experiences.${index}.company`}
                      {...register(`experiences.${index}.company`)}
                    />
                  </ApplyAiField>
                  <ApplyAiField
                    label="Title"
                    htmlFor={`experiences.${index}.title`}
                    error={errors.experiences?.[index]?.title?.message}
                  >
                    <Input
                      id={`experiences.${index}.title`}
                      {...register(`experiences.${index}.title`)}
                    />
                  </ApplyAiField>
                  <ApplyAiField
                    label="Location"
                    htmlFor={`experiences.${index}.location`}
                    error={errors.experiences?.[index]?.location?.message}
                  >
                    <Input
                      id={`experiences.${index}.location`}
                      {...register(`experiences.${index}.location`)}
                    />
                  </ApplyAiField>
                  <ApplyAiField
                    label="Start"
                    htmlFor={`experiences.${index}.startDate`}
                    error={errors.experiences?.[index]?.startDate?.message}
                  >
                    <Input
                      id={`experiences.${index}.startDate`}
                      type="month"
                      {...register(`experiences.${index}.startDate`)}
                    />
                  </ApplyAiField>
                  <ApplyAiField
                    label="End"
                    htmlFor={`experiences.${index}.endDate`}
                    error={errors.experiences?.[index]?.endDate?.message}
                  >
                    <Input
                      id={`experiences.${index}.endDate`}
                      type="month"
                      disabled={isCurrent}
                      {...register(`experiences.${index}.endDate`)}
                    />
                  </ApplyAiField>
                  <label className="flex items-center gap-2 self-end pb-2 text-sm text-zinc-700 dark:text-zinc-300">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-zinc-300"
                      {...register(`experiences.${index}.isCurrent`, {
                        onChange: (event) => {
                          if (event.target.checked) {
                            setValue(`experiences.${index}.endDate`, "");
                          }
                        },
                      })}
                    />
                    Current role
                  </label>
                </div>
                <ApplyAiField
                  label="Highlights"
                  htmlFor={`experiences.${index}.bullets`}
                  hint="One bullet per line. Do not add metrics you cannot stand behind."
                  error={errors.experiences?.[index]?.bullets?.message}
                >
                  <Textarea
                    id={`experiences.${index}.bullets`}
                    rows={4}
                    {...register(`experiences.${index}.bullets`)}
                  />
                </ApplyAiField>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => remove(index)}
                >
                  Remove role
                </Button>
              </div>
            );
          })}
        </div>
      )}
    </ApplyAiSection>
  );
}
