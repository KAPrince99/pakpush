export type CatalogItemType = "top" | "bottom" | "product";

export type CatalogItem = {
  id: string;
  name: string;
  type: CatalogItemType;
  imageUrl: string;
};

export type ModelOption = {
  id: string;
  name: string;
};

export type BackgroundOption = {
  id: string;
  label: string;
  kind: "preset" | "scene";
};

export type ChannelOption = {
  id: string;
  service: string;
  name: string;
};

export type JobStatus = "pending" | "processing" | "completed" | "failed";

export type MockJob = {
  id: string;
  status: JobStatus;
  polls: number;
  modelId: string;
  topItemId: string | null;
  bottomItemId: string | null;
  backgroundId: string;
  outputUrl: string | null;
  error: string | null;
};

export const MOCK_OUTPUT_URL =
  "https://placehold.co/1024x1280/f5f0e8/333333.jpeg?text=On-Model+dummy";

export const CATALOG_ITEMS: CatalogItem[] = [
  {
    id: "cat_linen_shirt",
    name: "Linen shirt",
    type: "top",
    imageUrl: "https://placehold.co/800x1000/f5f0e8/333333.jpeg?text=Linen+shirt",
  },
  {
    id: "cat_black_trousers",
    name: "Black trousers",
    type: "bottom",
    imageUrl:
      "https://placehold.co/800x1000/f5f0e8/333333.jpeg?text=Black+trousers",
  },
  {
    id: "cat_denim_jacket",
    name: "Denim jacket",
    type: "product",
    imageUrl:
      "https://placehold.co/800x1000/f5f0e8/333333.jpeg?text=Denim+jacket",
  },
];

export const MODELS: ModelOption[] = [
  { id: "amani", name: "Amani" },
  { id: "sade", name: "Sade" },
  { id: "ayo", name: "Ayo" },
  { id: "diego", name: "Diego" },
  { id: "ren", name: "Ren" },
  { id: "iris", name: "Iris" },
];

export const BACKGROUNDS: BackgroundOption[] = [
  { id: "ivory", label: "Ivory", kind: "preset" },
  { id: "white", label: "White", kind: "preset" },
  { id: "soft_grey", label: "Soft grey", kind: "preset" },
  { id: "yellow-lamp", label: "Yellow lamp wall", kind: "scene" },
  { id: "shutter-street", label: "Shutter street", kind: "scene" },
];

export const CHANNELS: ChannelOption[] = [
  { id: "ch_instagram", service: "instagram", name: "Pakpush Instagram" },
  { id: "ch_facebook", service: "facebook", name: "Pakpush Facebook" },
];
