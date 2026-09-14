import { useFieldArray, useFormContext } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApplyAiField } from "@/features/apply-ai/components/apply-ai-field";
import { ApplyAiSection } from "@/features/apply-ai/components/apply-ai-section";
import { createEmptyEducation } from "@/features/apply-ai/empty-rows";
import type { ApplyResumeFormValues } from "@/schemas/apply-ai/profile.schema";

export function ProfileEducationFields() {
  const form = useFormContext<ApplyResumeFormValues>();
  const education = useFieldArray({ control: form.control, name: "education" });

  return (
    <ApplyAiSection
      title="Education"
      action={
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => education.append(createEmptyEducation())}
        >
          Add education
        </Button>
      }
    >
      {education.fields.length === 0 ? (
        <p className="text-sm text-zinc-500">No education yet.</p>
      ) : (
        <div className="space-y-6">
          {education.fields.map((field, index) => (
            <div key={field.id} className="space-y-4 border-t border-zinc-100 pt-4 first:border-t-0 first:pt-0 dark:border-zinc-800">
              <div className="grid gap-3 sm:grid-cols-2">
                <ApplyAiField
                  label="Institution"
                  htmlFor={`education.${index}.institution`}
                  error={form.formState.errors.education?.[index]?.institution?.message}
                >
                  <Input id={`education.${index}.institution`} {...form.register(`education.${index}.institution`)} />
                </ApplyAiField>
                <ApplyAiField label="Degree" htmlFor={`education.${index}.degree`}>
                  <Input id={`education.${index}.degree`} {...form.register(`education.${index}.degree`)} />
                </ApplyAiField>
                <ApplyAiField label="Field" htmlFor={`education.${index}.field`}>
                  <Input id={`education.${index}.field`} {...form.register(`education.${index}.field`)} />
                </ApplyAiField>
                <ApplyAiField
                  label="Start"
                  htmlFor={`education.${index}.startDate`}
                  hint="YYYY-MM"
                  error={form.formState.errors.education?.[index]?.startDate?.message}
                >
                  <Input id={`education.${index}.startDate`} placeholder="2018-09" {...form.register(`education.${index}.startDate`)} />
                </ApplyAiField>
                <ApplyAiField
                  label="End"
                  htmlFor={`education.${index}.endDate`}
                  hint="YYYY-MM"
                  error={form.formState.errors.education?.[index]?.endDate?.message}
                >
                  <Input id={`education.${index}.endDate`} placeholder="2022-06" {...form.register(`education.${index}.endDate`)} />
                </ApplyAiField>
              </div>
              <Button type="button" variant="ghost" size="sm" onClick={() => education.remove(index)}>
                Remove education
              </Button>
            </div>
          ))}
        </div>
      )}
    </ApplyAiSection>
  );
}
