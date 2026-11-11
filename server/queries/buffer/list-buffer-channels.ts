"use server";

import { listBufferChannels } from "@/services/buffer";
import { requireCurrentUser } from "@/services/users";

export async function listBufferChannelsQuery(force = false) {
  const user = await requireCurrentUser();
  return listBufferChannels(user.id, { force });
}
