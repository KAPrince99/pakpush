import { AppError } from "@/lib/errors/app-error";

export type SafeErrorResult = {
  message: string;
  code: string;
};

export function toSafeError(error: unknown): SafeErrorResult {
  if (error instanceof AppError) {
    return { message: error.message, code: error.code };
  }

  if (error instanceof Error) {
    return { message: "Something went wrong. Please try again.", code: "INTERNAL" };
  }

  return { message: "Something went wrong. Please try again.", code: "INTERNAL" };
}

export function logServerError(error: unknown, context?: string) {
  const prefix = context ? `[${context}]` : "[server]";
  console.error(prefix, error);
}
