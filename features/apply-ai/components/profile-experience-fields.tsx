import { useFieldArray, useFormContext } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ApplyAiField } from "@/features/apply-ai/components/apply-ai-field";
import { ApplyAiSection } from "@/features/apply-ai/components/apply-ai-section";
import { createEmptyExperience } from "@/features/apply-ai/empty-rows";
import type { ApplyResumeFormValues } from "@/schemas/apply-ai/profile.schema";

export function ProfileExperienceFields() {
  const form = useFormContext<ApplyResumeFormValues>();
  const experiences = useFieldArray({
    control: form.control,
    name: "experiences",
  });

  return (
    <ApplyAiSection
      title="Experience"
      description="Real roles only. One bullet per line."
      action={
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => experiences.append(createEmptyExperience())}
        >
          Add role
        </Button>
      }
    >
      {experiences.fields.length === 0 ? (
        <p className="text-sm text-zinc-500">No roles yet.</p>
      ) : (
        <div className="space-y-6">
          {experiences.fields.map((field, index) => (
            <div key={field.id} className="space-y-4 border-t border-zinc-100 pt-4 first:border-t-0 first:pt-0 dark:border-zinc-800">
              <div className="grid gap-3 sm:grid-cols-2">
                <ApplyAiField
                  label="Title"
                  htmlFor={`experiences.${index}.title`}
                  error={form.formState.errors.experiences?.[index]?.title?.message}
                >
                  <Input id={`experiences.${index}.title`} {...form.register(`experiences.${index}.title`)} />
                </ApplyAiField>
                <ApplyAiField
                  label="Company"
                  htmlFor={`experiences.${index}.company`}
                  error={form.formState.errors.experiences?.[index]?.company?.message}
                >
                  <Input id={`experiences.${index}.company`} {...form.register(`experiences.${index}.company`)} />
                </ApplyAiField>
                <ApplyAiField label="Location" htmlFor={`experiences.${index}.location`}>
                  <Input id={`experiences.${index}.location`} {...form.register(`experiences.${index}.location`)} />
                </ApplyAiField>
                <ApplyAiField
                  label="Start"
                  htmlFor={`experiences.${index}.startDate`}
                  hint="YYYY-MM"
                  error={form.formState.errors.experiences?.[index]?.startDate?.message}
                >
                  <Input id={`experiences.${index}.startDate`} placeholder="2022-01" {...form.register(`experiences.${index}.startDate`)} />
                </ApplyAiField>
                <ApplyAiField
                  label="End"
                  htmlFor={`experiences.${index}.endDate`}
                  hint="YYYY-MM"
                  error={form.formState.errors.experiences?.[index]?.endDate?.message}
                >
                  <Input id={`experiences.${index}.endDate`} placeholder="2024-06" {...form.register(`experiences.${index}.endDate`)} />
                </ApplyAiField>
                <label className="flex items-center gap-2 self-end pb-2 text-sm text-zinc-700 dark:text-zinc-300">
                  <input type="checkbox" {...form.register(`experiences.${index}.isCurrent`)} />
                  Current role
                </label>
              </div>
              <ApplyAiField
                label="Bullets"
                htmlFor={`experiences.${index}.bulletsText`}
                hint="One accomplishment per line."
              >
                <Textarea id={`experiences.${index}.bulletsText`} rows={4} {...form.register(`experiences.${index}.bulletsText`)} />
              </ApplyAiField>
              <Button type="button" variant="ghost" size="sm" onClick={() => experiences.remove(index)}>
                Remove role
              </Button>
            </div>
          ))}
        </div>
      )}
    </ApplyAiSection>
  );
}
