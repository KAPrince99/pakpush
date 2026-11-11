import "server-only";

import { auth, currentUser } from "@clerk/nextjs/server";
import { AppError, logServerError } from "@/lib/errors";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { upsertUserSchema, type UpsertUserInput } from "@/schemas/users/user.schema";
import { ensureCreditWallet } from "@/services/usage";
import type { User, UserInsert } from "@/types/user";

const USER_COLUMNS =
  "id, clerk_id, email, full_name, avatar_url, plan, created_at, updated_at";

export async function getUserByClerkId(clerkId: string): Promise<User | null> {
  const supabase = await createServerSupabaseClient();

  const { data, error } = await supabase
    .from("users")
    .select(USER_COLUMNS)
    .eq("clerk_id", clerkId)
    .maybeSingle();

  if (error) {
    logServerError(error, "userService.getUserByClerkId");
    throw new AppError("Unable to load user.", "INTERNAL", 500);
  }

  return data;
}

export async function getUserById(userId: string): Promise<User | null> {
  const supabase = await createServerSupabaseClient();

  const { data, error } = await supabase
    .from("users")
    .select(USER_COLUMNS)
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    logServerError(error, "userService.getUserById");
    throw new AppError("Unable to load user.", "INTERNAL", 500);
  }

  return data;
}

async function getUserByClerkIdAdmin(clerkId: string): Promise<User | null> {
  const supabase = createAdminSupabaseClient();

  const { data, error } = await supabase
    .from("users")
    .select(USER_COLUMNS)
    .eq("clerk_id", clerkId)
    .maybeSingle();

  if (error) {
    logServerError(error, "userService.getUserByClerkIdAdmin");
    throw new AppError("Unable to load user.", "INTERNAL", 500);
  }

  return data;
}

/**
 * Prefer the Clerk session + the local users row so Server Actions do not
 * call Clerk's Backend API (development instances rate-limit that quickly).
 */
export async function requireCurrentUser(): Promise<User> {
  const { userId } = await auth();

  if (!userId) {
    throw AppError.unauthorized();
  }

  const existing = await getUserByClerkIdAdmin(userId);

  if (existing) {
    await ensureCreditWallet(existing.id);
    return existing;
  }

  return syncCurrentUser();
}

export async function syncCurrentUser(): Promise<User> {
  const clerkUser = await currentUser();

  if (!clerkUser) {
    throw AppError.unauthorized();
  }

  const email = clerkUser.primaryEmailAddress?.emailAddress;

  if (!email) {
    throw AppError.validation("A verified email address is required.");
  }

  const input = upsertUserSchema.parse({
    clerkId: clerkUser.id,
    email,
    fullName: clerkUser.fullName ?? null,
    avatarUrl: clerkUser.imageUrl || null,
  });

  const user = await upsertUser(input);
  await ensureCreditWallet(user.id);
  return user;
}

export async function upsertUser(input: UpsertUserInput): Promise<User> {
  const supabase = createAdminSupabaseClient();

  const payload: UserInsert = {
    clerk_id: input.clerkId,
    email: input.email,
    full_name: input.fullName ?? null,
    avatar_url: input.avatarUrl ?? null,
  };

  const { data, error } = await supabase
    .from("users")
    .upsert(payload, { onConflict: "clerk_id" })
    .select(USER_COLUMNS)
    .single();

  if (error) {
    logServerError(error, "userService.upsertUser");
    throw new AppError("Unable to save user.", "INTERNAL", 500);
  }

  return data;
}
