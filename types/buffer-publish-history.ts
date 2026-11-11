export type SucceededBufferPublish = {
  attemptId: string;
  operationId: string;
  channelId: string;
  imageUrl: string;
  imageUrls: string[];
  caption: string;
  format: "post" | "story";
  mode: "now" | "schedule";
  scheduledAt: string | null;
  createdAt: string;
  bufferPostId: string | null;
};

export type SucceededBufferPublishesPage = {
  items: SucceededBufferPublish[];
  totalCount: number;
  nextOffset: number | null;
};
