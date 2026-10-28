"use server";

import { hasBufferConnection } from "@/services/buffer";
import { requireCurrentUser } from "@/services/users";

export async function getBufferConnectionStatus() {
  const user = await requireCurrentUser();
  const connected = await hasBufferConnection(user.id);

  return { connected };
}
