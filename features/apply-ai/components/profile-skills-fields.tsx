import { useFieldArray, useFormContext } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { ApplyAiField } from "@/features/apply-ai/components/apply-ai-field";
import { ApplyAiSection } from "@/features/apply-ai/components/apply-ai-section";
import { APPLY_SKILL_CATEGORY_LABELS } from "@/features/apply-ai/constants";
import { createEmptySkill } from "@/features/apply-ai/empty-rows";
import {
  APPLY_SKILL_CATEGORIES,
  type ApplyResumeFormValues,
} from "@/schemas/apply-ai/profile.schema";

export function ProfileSkillsFields() {
  const form = useFormContext<ApplyResumeFormValues>();
  const skills = useFieldArray({ control: form.control, name: "skills" });

  return (
    <ApplyAiSection
      title="Skills"
      description="Only these skills can appear on a tailored CV."
      action={
        <Button type="button" variant="secondary" size="sm" onClick={() => skills.append(createEmptySkill())}>
          Add skill
        </Button>
      }
    >
      {skills.fields.length === 0 ? (
        <p className="text-sm text-zinc-500">No skills yet.</p>
      ) : (
        <div className="space-y-3">
          {skills.fields.map((field, index) => (
            <div key={field.id} className="grid gap-3 sm:grid-cols-[1fr_10rem_auto]">
              <ApplyAiField
                label="Skill"
                htmlFor={`skills.${index}.name`}
                error={form.formState.errors.skills?.[index]?.name?.message}
              >
                <Input id={`skills.${index}.name`} {...form.register(`skills.${index}.name`)} />
              </ApplyAiField>
              <ApplyAiField label="Category" htmlFor={`skills.${index}.category`}>
                <NativeSelect id={`skills.${index}.category`} {...form.register(`skills.${index}.category`)}>
                  {APPLY_SKILL_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {APPLY_SKILL_CATEGORY_LABELS[category]}
                    </option>
                  ))}
                </NativeSelect>
              </ApplyAiField>
              <div className="flex items-end">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => skills.remove(index)}
                >
                  Remove
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </ApplyAiSection>
  );
}
