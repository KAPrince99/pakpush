import "server-only";

import { auth } from "@clerk/nextjs/server";
import { authContextSchema } from "@/schemas/auth/auth-context.schema";
import { AppError } from "@/lib/errors";
import type { AuthContext, AuthState } from "@/types/auth";

export async function getAuthState(): Promise<AuthState> {
  const session = await auth();

  if (!session.userId) {
    return { isAuthenticated: false, context: null };
  }

  const context = authContextSchema.parse({
    userId: session.userId,
    sessionId: session.sessionId,
  });

  return {
    isAuthenticated: true,
    context,
  };
}

export async function getAuthContext(): Promise<AuthContext | null> {
  const state = await getAuthState();
  return state.isAuthenticated ? state.context : null;
}

export async function requireAuth(): Promise<AuthContext> {
  const state = await getAuthState();

  if (!state.isAuthenticated || !state.context) {
    throw AppError.unauthorized();
  }

  return state.context;
}
