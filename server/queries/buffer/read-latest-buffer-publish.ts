"use server";

import { readLatestBufferPublish } from "@/services/buffer";
import { requireCurrentUser } from "@/services/users";

export async function readLatestBufferPublishQuery(imageUrls: string[]) {
  const user = await requireCurrentUser();
  return readLatestBufferPublish(user.id, imageUrls);
}
