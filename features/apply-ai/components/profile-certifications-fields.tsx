"use client";

import { useFieldArray, useFormContext } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApplyAiField } from "@/features/apply-ai/components/apply-ai-field";
import { ApplyAiSection } from "@/features/apply-ai/components/apply-ai-section";
import { createEmptyCertification } from "@/features/apply-ai/empty-rows";
import type { ApplyProfileFormValues } from "@/schemas/apply-ai/profile.schema";

export function ProfileCertificationsFields() {
  const {
    control,
    register,
    formState: { errors },
  } = useFormContext<ApplyProfileFormValues>();
  const { fields, append, remove } = useFieldArray({
    control,
    name: "certifications",
    keyName: "_key",
  });

  return (
    <ApplyAiSection
      title="Certifications"
      action={
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => append(createEmptyCertification())}
        >
          Add certification
        </Button>
      }
    >
      {fields.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          No certifications added.
        </p>
      ) : (
        <div className="space-y-4">
          {fields.map((field, index) => (
            <div
              key={field._key}
              className="space-y-4 rounded-lg border border-zinc-100 p-4 dark:border-zinc-800"
            >
              <input type="hidden" {...register(`certifications.${index}.id`)} />
              <div className="grid gap-4 sm:grid-cols-2">
                <ApplyAiField
                  label="Name"
                  htmlFor={`certifications.${index}.name`}
                  error={errors.certifications?.[index]?.name?.message}
                >
                  <Input
                    id={`certifications.${index}.name`}
                    {...register(`certifications.${index}.name`)}
                  />
                </ApplyAiField>
                <ApplyAiField
                  label="Issuer"
                  htmlFor={`certifications.${index}.issuer`}
                  error={errors.certifications?.[index]?.issuer?.message}
                >
                  <Input
                    id={`certifications.${index}.issuer`}
                    {...register(`certifications.${index}.issuer`)}
                  />
                </ApplyAiField>
                <ApplyAiField
                  label="Issued"
                  htmlFor={`certifications.${index}.issuedOn`}
                  error={errors.certifications?.[index]?.issuedOn?.message}
                >
                  <Input
                    id={`certifications.${index}.issuedOn`}
                    type="month"
                    {...register(`certifications.${index}.issuedOn`)}
                  />
                </ApplyAiField>
                <ApplyAiField
                  label="URL"
                  htmlFor={`certifications.${index}.url`}
                  error={errors.certifications?.[index]?.url?.message}
                >
                  <Input
                    id={`certifications.${index}.url`}
                    type="url"
                    placeholder="https://"
                    {...register(`certifications.${index}.url`)}
                  />
                </ApplyAiField>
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
