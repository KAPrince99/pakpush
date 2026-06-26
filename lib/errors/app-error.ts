export type AppErrorCode =
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "VALIDATION"
  | "CONFLICT"
  | "INTERNAL";

export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly statusCode: number;

  constructor(
    message: string,
    code: AppErrorCode = "INTERNAL",
    statusCode = 500,
  ) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.statusCode = statusCode;
  }

  static unauthorized(message = "You must be signed in.") {
    return new AppError(message, "UNAUTHORIZED", 401);
  }

  static forbidden(message = "You do not have permission.") {
    return new AppError(message, "FORBIDDEN", 403);
  }

  static notFound(message = "Resource not found.") {
    return new AppError(message, "NOT_FOUND", 404);
  }

  static validation(message = "Invalid input.") {
    return new AppError(message, "VALIDATION", 400);
  }

  static conflict(message = "Resource already exists.") {
    return new AppError(message, "CONFLICT", 409);
  }
}
