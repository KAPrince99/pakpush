import { useFieldArray, useFormContext } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ApplyAiField } from "@/features/apply-ai/components/apply-ai-field";
import { ApplyAiSection } from "@/features/apply-ai/components/apply-ai-section";
import { createEmptyProject } from "@/features/apply-ai/empty-rows";
import type { ApplyResumeFormValues } from "@/schemas/apply-ai/profile.schema";

export function ProfileProjectsFields() {
  const form = useFormContext<ApplyResumeFormValues>();
  const projects = useFieldArray({ control: form.control, name: "projects" });

  return (
    <ApplyAiSection
      title="Projects"
      description="Optional. One bullet per line. Technologies comma-separated."
      action={
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => projects.append(createEmptyProject())}
        >
          Add project
        </Button>
      }
    >
      {projects.fields.length === 0 ? (
        <p className="text-sm text-zinc-500">No projects yet.</p>
      ) : (
        <div className="space-y-6">
          {projects.fields.map((field, index) => (
            <div key={field.id} className="space-y-4 border-t border-zinc-100 pt-4 first:border-t-0 first:pt-0 dark:border-zinc-800">
              <div className="grid gap-3 sm:grid-cols-2">
                <ApplyAiField
                  label="Name"
                  htmlFor={`projects.${index}.name`}
                  error={form.formState.errors.projects?.[index]?.name?.message}
                >
                  <Input id={`projects.${index}.name`} {...form.register(`projects.${index}.name`)} />
                </ApplyAiField>
                <ApplyAiField
                  label="Technologies"
                  htmlFor={`projects.${index}.technologiesText`}
                >
                  <Input
                    id={`projects.${index}.technologiesText`}
                    placeholder="React, Node.js"
                    {...form.register(`projects.${index}.technologiesText`)}
                  />
                </ApplyAiField>
              </div>
              <ApplyAiField label="Description" htmlFor={`projects.${index}.description`}>
                <Input id={`projects.${index}.description`} {...form.register(`projects.${index}.description`)} />
              </ApplyAiField>
              <ApplyAiField label="Bullets" htmlFor={`projects.${index}.bulletsText`}>
                <Textarea id={`projects.${index}.bulletsText`} rows={3} {...form.register(`projects.${index}.bulletsText`)} />
              </ApplyAiField>
              <Button type="button" variant="ghost" size="sm" onClick={() => projects.remove(index)}>
                Remove project
              </Button>
            </div>
          ))}
        </div>
      )}
    </ApplyAiSection>
  );
}
