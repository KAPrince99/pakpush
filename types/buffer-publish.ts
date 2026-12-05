export type SavedBufferPublishChannel = {
  id: string;
  channelId: string;
  status: "pending" | "succeeded" | "failed" | "unknown";
  bufferPostId: string | null;
  errorMessage: string | null;
};

export type SavedBufferPublish = {
  id: string;
  imageKey: string;
  reused: boolean;
  channels: SavedBufferPublishChannel[];
};

export type PreparedBufferPublishResult = {
  mode: "now" | "schedule";
  channels: SavedBufferPublishChannel[];
};
