import { useFieldArray, useFormContext } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApplyAiField } from "@/features/apply-ai/components/apply-ai-field";
import { ApplyAiSection } from "@/features/apply-ai/components/apply-ai-section";
import { createEmptyCertification } from "@/features/apply-ai/empty-rows";
import type { ApplyResumeFormValues } from "@/schemas/apply-ai/profile.schema";

export function ProfileCertificationsFields() {
  const form = useFormContext<ApplyResumeFormValues>();
  const certifications = useFieldArray({
    control: form.control,
    name: "certifications",
  });

  return (
    <ApplyAiSection
      title="Certifications"
      action={
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => certifications.append(createEmptyCertification())}
        >
          Add certification
        </Button>
      }
    >
      {certifications.fields.length === 0 ? (
        <p className="text-sm text-zinc-500">No certifications yet.</p>
      ) : (
        <div className="space-y-6">
          {certifications.fields.map((field, index) => (
            <div key={field.id} className="space-y-4 border-t border-zinc-100 pt-4 first:border-t-0 first:pt-0 dark:border-zinc-800">
              <div className="grid gap-3 sm:grid-cols-2">
                <ApplyAiField
                  label="Name"
                  htmlFor={`certifications.${index}.name`}
                  error={form.formState.errors.certifications?.[index]?.name?.message}
                >
                  <Input id={`certifications.${index}.name`} {...form.register(`certifications.${index}.name`)} />
                </ApplyAiField>
                <ApplyAiField label="Issuer" htmlFor={`certifications.${index}.issuer`}>
                  <Input id={`certifications.${index}.issuer`} {...form.register(`certifications.${index}.issuer`)} />
                </ApplyAiField>
                <ApplyAiField
                  label="Issued"
                  htmlFor={`certifications.${index}.issuedOn`}
                  hint="YYYY-MM"
                  error={form.formState.errors.certifications?.[index]?.issuedOn?.message}
                >
                  <Input id={`certifications.${index}.issuedOn`} placeholder="2023-04" {...form.register(`certifications.${index}.issuedOn`)} />
                </ApplyAiField>
              </div>
              <Button type="button" variant="ghost" size="sm" onClick={() => certifications.remove(index)}>
                Remove certification
              </Button>
            </div>
          ))}
        </div>
      )}
    </ApplyAiSection>
  );
}
