import { AppError, logServerError, toSafeError } from "@/lib/errors";
import {
  actionFailure,
  actionSuccess,
  type ActionResult,
} from "@/lib/actions/result";

export async function runAction<T>(
  handler: () => Promise<T>,
  context?: string,
): Promise<ActionResult<T>> {
  try {
    const data = await handler();
    return actionSuccess(data);
  } catch (error) {
    logServerError(error, context);
    const safe = toSafeError(error);
    return actionFailure(safe.message, safe.code);
  }
}

export async function runActionOrThrow<T>(
  handler: () => Promise<T>,
  context?: string,
): Promise<T> {
  try {
    return await handler();
  } catch (error) {
    logServerError(error, context);
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError("Something went wrong. Please try again.", "INTERNAL", 500);
  }
}
