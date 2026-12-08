import type { Database } from "@/types/database";

export type StudioOnboardingKey =
  | "flat_lay"
  | "on_model"
  | "image_reference"
  | "virtual_try_on"
  | "buffer_post";

export type StudioOnboardingStatus =
  | "not_started"
  | "skipped"
  | "completed";

export type StudioOnboardingRow =
  Database["public"]["Tables"]["studio_onboarding"]["Row"];

export type StudioOnboardingState = {
  studioKey: StudioOnboardingKey;
  status: StudioOnboardingStatus;
  completedAt: string | null;
  updatedAt: string | null;
};
