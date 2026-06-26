"use server";

import { getAuthState } from "@/services/auth/auth.service";

export async function getAuthSessionQuery() {
  return getAuthState();
}
