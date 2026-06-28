import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "@/types/database";
import { cookies } from "next/headers";
import { clientEnv } from "@/lib/env/client";

export async function createServerSupabaseClient() {
  const cookieStore = await cookies();
  const { getToken } = await auth();

  let clerkToken: string | null = null;

  try {
    clerkToken = await getToken({ template: "supabase" });
  } catch {
    // Clerk JWT template not configured — RLS-backed queries need the
    // "supabase" template in the Clerk dashboard. Server actions that
    // require auth should use the admin client with explicit user scoping.
  }

  return createServerClient<Database>(
    clientEnv.NEXT_PUBLIC_SUPABASE_URL,
    clientEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // Called from a Server Component where cookies cannot be set.
          }
        },
      },
      global: {
        headers: clerkToken
          ? { Authorization: `Bearer ${clerkToken}` }
          : undefined,
      },
    },
  );
}
