import type { UploadedModel } from "@/features/models/types";

/** Same upload shape as model portraits — reuses the shared upload schema. */
export type UploadedReference = UploadedModel;

export type UploadedClothing = UploadedModel & {
  confirmedTop: boolean;
};
