export const STUDIO_PUBLISH_IMAGE_PAGE_SIZE = 12;

export type StudioPublishImage = {
  id: string;
  imageUrl: string;
  createdAt: string;
  kind: "flat-lay" | "on-model" | "image-reference" | "virtual-try-on";
  label: string;
};

export type StudioPublishImagesPage = {
  items: StudioPublishImage[];
  hasMore: boolean;
};
