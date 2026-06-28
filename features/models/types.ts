export type Model = {
  id: string;
  name: string;
  imageUrl: string;
};

export type UploadedModel = {
  file: File;
  previewUrl: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
};

export type ActiveModel = {
  imageUrl: string;
  name: string;
  source: "preset" | "upload";
};
