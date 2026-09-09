"use client";

import { useFormContext } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ApplyAiField } from "@/features/apply-ai/components/apply-ai-field";
import { ApplyAiSection } from "@/features/apply-ai/components/apply-ai-section";
import type { ApplyProfileFormValues } from "@/schemas/apply-ai/profile.schema";

export function ProfilePersonalFields() {
  const {
    register,
    formState: { errors },
  } = useFormContext<ApplyProfileFormValues>();

  return (
    <>
      <ApplyAiSection
        title="Personal information"
        description="How you want to appear on tailored applications."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <ApplyAiField
            label="Full name"
            htmlFor="fullName"
            error={errors.fullName?.message}
          >
            <Input id="fullName" autoComplete="name" {...register("fullName")} />
          </ApplyAiField>
          <ApplyAiField
            label="Email"
            htmlFor="email"
            error={errors.email?.message}
          >
            <Input
              id="email"
              type="email"
              autoComplete="email"
              {...register("email")}
            />
          </ApplyAiField>
          <ApplyAiField
            label="Phone"
            htmlFor="phone"
            error={errors.phone?.message}
          >
            <Input id="phone" type="tel" autoComplete="tel" {...register("phone")} />
          </ApplyAiField>
          <ApplyAiField
            label="Location"
            htmlFor="location"
            error={errors.location?.message}
          >
            <Input
              id="location"
              autoComplete="address-level2"
              placeholder="City, country"
              {...register("location")}
            />
          </ApplyAiField>
        </div>
        <ApplyAiField
          label="Headline"
          htmlFor="headline"
          hint="A short line, such as Product engineer focused on AI applications."
          error={errors.headline?.message}
        >
          <Input id="headline" {...register("headline")} />
        </ApplyAiField>
        <ApplyAiField
          label="Professional summary"
          htmlFor="professionalSummary"
          error={errors.professionalSummary?.message}
        >
          <Textarea
            id="professionalSummary"
            rows={5}
            {...register("professionalSummary")}
          />
        </ApplyAiField>
      </ApplyAiSection>

      <ApplyAiSection
        title="Links"
        description="Optional. Use full URLs including https://."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <ApplyAiField
            label="LinkedIn"
            htmlFor="linkedinUrl"
            error={errors.linkedinUrl?.message}
          >
            <Input
              id="linkedinUrl"
              type="url"
              placeholder="https://"
              {...register("linkedinUrl")}
            />
          </ApplyAiField>
          <ApplyAiField
            label="GitHub"
            htmlFor="githubUrl"
            error={errors.githubUrl?.message}
          >
            <Input
              id="githubUrl"
              type="url"
              placeholder="https://"
              {...register("githubUrl")}
            />
          </ApplyAiField>
          <ApplyAiField
            label="Portfolio"
            htmlFor="portfolioUrl"
            error={errors.portfolioUrl?.message}
          >
            <Input
              id="portfolioUrl"
              type="url"
              placeholder="https://"
              {...register("portfolioUrl")}
            />
          </ApplyAiField>
          <ApplyAiField
            label="Website"
            htmlFor="websiteUrl"
            error={errors.websiteUrl?.message}
          >
            <Input
              id="websiteUrl"
              type="url"
              placeholder="https://"
              {...register("websiteUrl")}
            />
          </ApplyAiField>
        </div>
      </ApplyAiSection>
    </>
  );
}
