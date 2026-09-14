import type { ApplyResume } from "@/schemas/apply-ai/profile.schema";
import type { Database } from "@/types/database";

export type ApplyProfileRecord =
  Database["public"]["Tables"]["apply_profiles"]["Row"];
export type ApplyProfileInsert =
  Database["public"]["Tables"]["apply_profiles"]["Insert"];

export type ApplyProfileDefaults = {
  fullName: string | null;
  email: string;
};

export type ApplyProfileQueryResult = {
  resume: ApplyResume | null;
  defaults: ApplyProfileDefaults;
};
