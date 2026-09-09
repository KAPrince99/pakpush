"use client";

import { useFieldArray, useFormContext } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApplyAiField } from "@/features/apply-ai/components/apply-ai-field";
import { ApplyAiSection } from "@/features/apply-ai/components/apply-ai-section";
import { createEmptyEducation } from "@/features/apply-ai/empty-rows";
import type { ApplyProfileFormValues } from "@/schemas/apply-ai/profile.schema";

export function ProfileEducationFields() {
  const {
    control,
    register,
    formState: { errors },
  } = useFormContext<ApplyProfileFormValues>();
  const { fields, append, remove } = useFieldArray({
    control,
    name: "education",
    keyName: "_key",
  });

  return (
    <ApplyAiSection
      title="Education"
      action={
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => append(createEmptyEducation())}
        >
          Add education
        </Button>
      }
    >
      {fields.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          No education added.
        </p>
      ) : (
        <div className="space-y-4">
          {fields.map((field, index) => (
            <div
              key={field._key}
              className="space-y-4 rounded-lg border border-zinc-100 p-4 dark:border-zinc-800"
            >
              <input type="hidden" {...register(`education.${index}.id`)} />
              <div className="grid gap-4 sm:grid-cols-2">
                <ApplyAiField
                  label="Institution"
                  htmlFor={`education.${index}.institution`}
                  error={errors.education?.[index]?.institution?.message}
                >
                  <Input
                    id={`education.${index}.institution`}
                    {...register(`education.${index}.institution`)}
                  />
                </ApplyAiField>
                <ApplyAiField
                  label="Degree"
                  htmlFor={`education.${index}.degree`}
                  error={errors.education?.[index]?.degree?.message}
                >
                  <Input
                    id={`education.${index}.degree`}
                    {...register(`education.${index}.degree`)}
                  />
                </ApplyAiField>
                <ApplyAiField
                  label="Field"
                  htmlFor={`education.${index}.field`}
                  error={errors.education?.[index]?.field?.message}
                >
                  <Input
                    id={`education.${index}.field`}
                    {...register(`education.${index}.field`)}
                  />
                </ApplyAiField>
                <div className="grid grid-cols-2 gap-3">
                  <ApplyAiField
                    label="Start"
                    htmlFor={`education.${index}.startDate`}
                    error={errors.education?.[index]?.startDate?.message}
                  >
                    <Input
                      id={`education.${index}.startDate`}
                      type="month"
                      {...register(`education.${index}.startDate`)}
                    />
                  </ApplyAiField>
                  <ApplyAiField
                    label="End"
                    htmlFor={`education.${index}.endDate`}
                    error={errors.education?.[index]?.endDate?.message}
                  >
                    <Input
                      id={`education.${index}.endDate`}
                      type="month"
                      {...register(`education.${index}.endDate`)}
                    />
                  </ApplyAiField>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => remove(index)}
              >
                Remove
              </Button>
            </div>
          ))}
        </div>
      )}
    </ApplyAiSection>
  );
}
