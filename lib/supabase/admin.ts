import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { clientEnv } from "@/lib/env/client";
import { serverEnv } from "@/lib/env/server";

export function createAdminSupabaseClient() {
  if (!serverEnv.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is not configured.");
  }

  return createClient<Database>(
    clientEnv.NEXT_PUBLIC_SUPABASE_URL,
    serverEnv.SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    },
  );
}
