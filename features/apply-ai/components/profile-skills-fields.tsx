"use client";

import { useFieldArray, useFormContext } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { ApplyAiField } from "@/features/apply-ai/components/apply-ai-field";
import { ApplyAiSection } from "@/features/apply-ai/components/apply-ai-section";
import { APPLY_SKILL_CATEGORY_LABELS } from "@/features/apply-ai/constants";
import { createEmptySkill } from "@/features/apply-ai/empty-rows";
import { APPLY_SKILL_CATEGORIES } from "@/schemas/apply-ai/profile.schema";
import type { ApplyProfileFormValues } from "@/schemas/apply-ai/profile.schema";

export function ProfileSkillsFields() {
  const {
    control,
    register,
    formState: { errors },
  } = useFormContext<ApplyProfileFormValues>();
  const { fields, append, remove } = useFieldArray({
    control,
    name: "skills",
    keyName: "_key",
  });

  return (
    <ApplyAiSection
      title="Skills"
      description="Only list skills you actually have. Missing job requirements stay missing."
      action={
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => append(createEmptySkill())}
        >
          Add skill
        </Button>
      }
    >
      {fields.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          No skills yet. Add the technologies and strengths from your real work.
        </p>
      ) : (
        <div className="space-y-3">
          {fields.map((field, index) => (
            <div
              key={field._key}
              className="grid gap-3 rounded-lg border border-zinc-100 p-3 dark:border-zinc-800 sm:grid-cols-[1fr_10rem_auto] sm:items-end"
            >
              <input type="hidden" {...register(`skills.${index}.id`)} />
              <ApplyAiField
                label="Skill"
                htmlFor={`skills.${index}.name`}
                error={errors.skills?.[index]?.name?.message}
              >
                <Input
                  id={`skills.${index}.name`}
                  {...register(`skills.${index}.name`)}
                />
              </ApplyAiField>
              <ApplyAiField
                label="Category"
                htmlFor={`skills.${index}.category`}
                error={errors.skills?.[index]?.category?.message}
              >
                <NativeSelect
                  id={`skills.${index}.category`}
                  {...register(`skills.${index}.category`)}
                >
                  {APPLY_SKILL_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {APPLY_SKILL_CATEGORY_LABELS[category]}
                    </option>
                  ))}
                </NativeSelect>
              </ApplyAiField>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="mb-0.5"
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
