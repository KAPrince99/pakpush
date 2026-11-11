import type { Database } from "@/types/database";

type BufferConnectionRow =
  Database["public"]["Tables"]["buffer_connections"]["Row"];

export type BufferConnection = Omit<
  BufferConnectionRow,
  "access_token" | "refresh_token" | "channels" | "channels_fetched_at"
>;

export type BufferConnectionInsert =
  Database["public"]["Tables"]["buffer_connections"]["Insert"];
