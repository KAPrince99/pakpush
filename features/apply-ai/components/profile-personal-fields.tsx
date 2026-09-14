import { useFormContext } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ApplyAiField } from "@/features/apply-ai/components/apply-ai-field";
import { ApplyAiSection } from "@/features/apply-ai/components/apply-ai-section";
import type { ApplyResumeFormValues } from "@/schemas/apply-ai/profile.schema";

export function ProfilePersonalFields() {
  const form = useFormContext<ApplyResumeFormValues>();
  const errors = form.formState.errors;

  return (
    <>
      <ApplyAiSection
        title="Personal"
        description="Contact details shown on the tailored CV."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <ApplyAiField label="Full name" htmlFor="fullName" error={errors.fullName?.message}>
            <Input id="fullName" {...form.register("fullName")} />
          </ApplyAiField>
          <ApplyAiField label="Email" htmlFor="email" error={errors.email?.message}>
            <Input id="email" type="email" {...form.register("email")} />
          </ApplyAiField>
          <ApplyAiField label="Phone" htmlFor="phone" error={errors.phone?.message}>
            <Input id="phone" {...form.register("phone")} />
          </ApplyAiField>
          <ApplyAiField label="Location" htmlFor="location" error={errors.location?.message}>
            <Input id="location" {...form.register("location")} />
          </ApplyAiField>
          <ApplyAiField
            label="Headline"
            htmlFor="headline"
            error={errors.headline?.message}
          >
            <Input id="headline" {...form.register("headline")} />
          </ApplyAiField>
        </div>
      </ApplyAiSection>

      <ApplyAiSection title="Summary">
        <ApplyAiField
          label="Professional summary"
          htmlFor="professionalSummary"
          error={errors.professionalSummary?.message}
        >
          <Textarea id="professionalSummary" rows={5} {...form.register("professionalSummary")} />
        </ApplyAiField>
      </ApplyAiSection>

      <ApplyAiSection title="Links">
        <div className="grid gap-4 sm:grid-cols-2">
          <ApplyAiField label="LinkedIn" htmlFor="linkedinUrl" error={errors.linkedinUrl?.message}>
            <Input id="linkedinUrl" type="url" {...form.register("linkedinUrl")} />
          </ApplyAiField>
          <ApplyAiField label="GitHub" htmlFor="githubUrl" error={errors.githubUrl?.message}>
            <Input id="githubUrl" type="url" {...form.register("githubUrl")} />
          </ApplyAiField>
          <ApplyAiField
            label="Portfolio"
            htmlFor="portfolioUrl"
            error={errors.portfolioUrl?.message}
          >
            <Input id="portfolioUrl" type="url" {...form.register("portfolioUrl")} />
          </ApplyAiField>
          <ApplyAiField label="Website" htmlFor="websiteUrl" error={errors.websiteUrl?.message}>
            <Input id="websiteUrl" type="url" {...form.register("websiteUrl")} />
          </ApplyAiField>
        </div>
      </ApplyAiSection>
    </>
  );
}
