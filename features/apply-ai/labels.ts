import type { ApplyApplicationStatus } from "@/types/apply-ai";

export const APPLY_APPLICATION_STATUS_LABELS: Record<
  ApplyApplicationStatus,
  string
> = {
  interested: "Interested",
  applied: "Applied",
  interview: "Interview",
  rejected: "Rejected",
  offer: "Offer",
};

export const APPLY_SENIORITY_LABELS = {
  intern: "Intern",
  junior: "Junior",
  mid: "Mid-level",
  senior: "Senior",
  staff: "Staff",
  principal: "Principal",
  lead: "Lead",
  manager: "Manager",
  director: "Director",
  unknown: "Not stated",
} as const;
