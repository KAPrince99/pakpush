import type { UploadedModel } from "@/features/models/types";
import type { FlatLayMultiProductDetection } from "@/schemas/flat-lay/product-detection.schema";
import type { FlatLayOutputMode } from "@/types/flat-lay-generation";

export type FlatLayProductPhoto = UploadedModel & {
  id: string;
  confirmed: boolean;
};

/** Client selection before generate; null when 2+ photos and user has not chosen yet. */
export type FlatLayClientOutputMode = FlatLayOutputMode | null;

export type FlatLayEditorPanel = "result" | "settings";

export type FlatLaySettingsSection = "product";

export type { FlatLayMultiProductDetection, FlatLayOutputMode };
