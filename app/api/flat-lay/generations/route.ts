import { NextResponse, type NextRequest } from "next/server";
import { AppError } from "@/lib/errors";
import { jsonRouteError, readIdempotencyKey } from "@/lib/api/route-error";
import {
  FLAT_LAY_MAX_PRODUCT_IMAGES,
  FLAT_LAY_SESSION_TITLE,
} from "@/features/flat-lay/constants";
import { modelUploadSchema } from "@/schemas/models/model-upload.schema";
import {
  createFlatLayGenerationInputSchema,
  type CreateFlatLayGenerationInput,
} from "@/schemas/flat-lay/flat-lay-generation.schema";
import { flatLayMultiProductDetectionSchema } from "@/schemas/flat-lay/product-detection.schema";
import { createUiActor } from "@/services/actors";
import { createFlatLayGenerationForActor } from "@/services/flat-lay-generations/create-flat-lay-generation.service";
import { uploadModelImage } from "@/services/storage";
import { requireCurrentUser } from "@/services/users";

export const runtime = "nodejs";
export const maxDuration = 60;

async function uploadProductFile(userId: string, file: File) {
  const parsed = modelUploadSchema.parse(file);
  const buffer = Buffer.from(await parsed.arrayBuffer());
  const { publicUrl } = await uploadModelImage(userId, buffer, {
    contentType: parsed.type || "image/jpeg",
  });
  return publicUrl;
}

function readOptionalString(form: FormData, key: string): string | undefined {
  const value = form.get(key);
  if (value == null || value === "") {
    return undefined;
  }
  if (typeof value !== "string") {
    throw AppError.validation(`${key} must be text.`);
  }
  return value;
}

async function parseCreateFormData(
  form: FormData,
  userId: string,
): Promise<CreateFlatLayGenerationInput> {
  const files = form
    .getAll("productFiles")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0);
  const urlEntries = form
    .getAll("productImageUrls")
    .filter((entry): entry is string => typeof entry === "string" && entry.trim().length > 0)
    .map((entry) => entry.trim());

  if (files.length > 0 && urlEntries.length > 0) {
    throw AppError.validation(
      "Send productFiles or productImageUrls, not both.",
    );
  }

  if (files.length === 0 && urlEntries.length === 0) {
    throw AppError.validation("At least one product photo is required.");
  }

  if (files.length > FLAT_LAY_MAX_PRODUCT_IMAGES) {
    throw AppError.validation("Too many product photos.");
  }

  const productImageUrls =
    files.length > 0
      ? await Promise.all(files.map((file) => uploadProductFile(userId, file)))
      : urlEntries;

  const multiDetectionRaw = readOptionalString(form, "multiDetection");
  const multiDetection = multiDetectionRaw
    ? flatLayMultiProductDetectionSchema.parse(JSON.parse(multiDetectionRaw))
    : undefined;

  return createFlatLayGenerationInputSchema.parse({
    productImageUrls,
    outputMode: readOptionalString(form, "outputMode") ?? "single",
    batchId: readOptionalString(form, "batchId") ?? null,
    multiDetection,
    projectName:
      readOptionalString(form, "projectName") ?? FLAT_LAY_SESSION_TITLE,
    projectId: readOptionalString(form, "projectId"),
    generationNote: readOptionalString(form, "generationNote"),
    backgroundPreset: readOptionalString(form, "backgroundPreset"),
  });
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireCurrentUser();
    const contentType = request.headers.get("content-type") ?? "";
    if (!contentType.includes("multipart/form-data")) {
      throw AppError.validation(
        "Create Flat Lay expects multipart/form-data.",
      );
    }

    const form = await request.formData();
    const input = await parseCreateFormData(form, user.id);
    const idempotencyKey = readIdempotencyKey(
      request.headers.get("idempotency-key"),
    );
    const data = await createFlatLayGenerationForActor(
      createUiActor(user.id),
      input,
      idempotencyKey,
    );
    return NextResponse.json({ data });
  } catch (error) {
    return jsonRouteError(error, "flatLay.generations.create");
  }
}
