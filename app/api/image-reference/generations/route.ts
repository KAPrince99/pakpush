import { NextResponse, type NextRequest } from "next/server";
import { getModelById } from "@/features/models/catalog";
import { IMAGE_REFERENCE_SESSION_TITLE } from "@/features/image-reference/constants";
import { AppError } from "@/lib/errors";
import { jsonRouteError, readIdempotencyKey } from "@/lib/api/route-error";
import { modelUploadSchema } from "@/schemas/models/model-upload.schema";
import {
  createImageReferenceGenerationInputSchema,
  type CreateImageReferenceGenerationInput,
} from "@/schemas/image-reference/image-reference-generation.schema";
import { createUiActor } from "@/services/actors";
import { createImageReferenceGenerationForActor } from "@/services/image-reference-generations/create-image-reference-generation.service";
import { uploadModelImage } from "@/services/storage";
import { requireCurrentUser } from "@/services/users";

export const runtime = "nodejs";
export const maxDuration = 60;

async function uploadSlotFile(userId: string, file: File) {
  const parsed = modelUploadSchema.parse(file);
  const buffer = Buffer.from(await parsed.arrayBuffer());
  const { fileId, publicUrl } = await uploadModelImage(userId, buffer, {
    contentType: parsed.type || "image/jpeg",
  });
  return { fileId, publicUrl };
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

function readOptionalFile(form: FormData, key: string): File | undefined {
  const value = form.get(key);
  if (!(value instanceof File) || value.size === 0) {
    return undefined;
  }
  return value;
}

async function resolveSlotUrl(input: {
  userId: string;
  file: File | undefined;
  url: string | undefined;
  label: string;
}): Promise<string | undefined> {
  if (input.file && input.url) {
    throw AppError.validation(
      `Send ${input.label} as a file or URL, not both.`,
    );
  }
  if (input.file) {
    const uploaded = await uploadSlotFile(input.userId, input.file);
    return uploaded.publicUrl;
  }
  return input.url;
}

async function parseCreateFormData(
  form: FormData,
  userId: string,
): Promise<CreateImageReferenceGenerationInput> {
  const modelSourceRaw = readOptionalString(form, "modelSource") ?? "none";
  if (
    modelSourceRaw !== "none" &&
    modelSourceRaw !== "preset" &&
    modelSourceRaw !== "upload"
  ) {
    throw AppError.validation("modelSource must be none, preset, or upload.");
  }
  const modelSource = modelSourceRaw;

  const referenceFile = readOptionalFile(form, "referenceFile");
  const referenceImageUrlField = readOptionalString(form, "referenceImageUrl");
  if (referenceFile && referenceImageUrlField) {
    throw AppError.validation(
      "Send referenceFile or referenceImageUrl, not both.",
    );
  }
  let referenceImageUrl: string;
  if (referenceFile) {
    referenceImageUrl = (await uploadSlotFile(userId, referenceFile)).publicUrl;
  } else if (referenceImageUrlField) {
    referenceImageUrl = referenceImageUrlField;
  } else {
    throw AppError.validation("A reference photo is required.");
  }

  const modelFile = readOptionalFile(form, "modelFile");
  const modelImageUrlField = readOptionalString(form, "modelImageUrl");
  const modelRefField = readOptionalString(form, "modelRef");

  let modelRef: string | undefined;
  let modelImageUrl: string | undefined;

  if (modelSource === "upload") {
    if (modelFile && modelImageUrlField) {
      throw AppError.validation("Send modelFile or modelImageUrl, not both.");
    }
    if (modelFile) {
      const uploaded = await uploadSlotFile(userId, modelFile);
      modelRef = uploaded.fileId;
      modelImageUrl = uploaded.publicUrl;
    } else if (modelImageUrlField && modelRefField) {
      modelRef = modelRefField;
      modelImageUrl = modelImageUrlField;
    } else if (modelImageUrlField) {
      modelRef = modelImageUrlField;
      modelImageUrl = modelImageUrlField;
    } else {
      throw AppError.validation("Upload a model photo or skip the model step.");
    }
  } else if (modelSource === "preset") {
    if (!modelRefField) {
      throw AppError.validation("Select a model or skip the model step.");
    }
    if (modelImageUrlField) {
      modelRef = modelRefField;
      modelImageUrl = modelImageUrlField;
    } else {
      const model = getModelById(modelRefField);
      if (!model) {
        throw AppError.validation("Selected model was not found.");
      }
      modelRef = model.id;
      modelImageUrl = model.imageUrl;
    }
  }

  const [topFrontUrl, topBackUrl, bottomFrontUrl, bottomBackUrl] =
    await Promise.all([
      resolveSlotUrl({
        userId,
        file: readOptionalFile(form, "topFrontFile"),
        url: readOptionalString(form, "topFrontUrl"),
        label: "topFront",
      }),
      resolveSlotUrl({
        userId,
        file: readOptionalFile(form, "topBackFile"),
        url: readOptionalString(form, "topBackUrl"),
        label: "topBack",
      }),
      resolveSlotUrl({
        userId,
        file: readOptionalFile(form, "bottomFrontFile"),
        url: readOptionalString(form, "bottomFrontUrl"),
        label: "bottomFront",
      }),
      resolveSlotUrl({
        userId,
        file: readOptionalFile(form, "bottomBackFile"),
        url: readOptionalString(form, "bottomBackUrl"),
        label: "bottomBack",
      }),
    ]);

  return createImageReferenceGenerationInputSchema.parse({
    referenceImageUrl,
    modelSource,
    modelRef,
    modelImageUrl,
    topFrontUrl,
    topBackUrl,
    bottomFrontUrl,
    bottomBackUrl,
    projectName:
      readOptionalString(form, "projectName") ?? IMAGE_REFERENCE_SESSION_TITLE,
    projectId: readOptionalString(form, "projectId"),
    generationNote: readOptionalString(form, "generationNote"),
  });
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireCurrentUser();
    const contentType = request.headers.get("content-type") ?? "";
    if (!contentType.includes("multipart/form-data")) {
      throw AppError.validation(
        "Create Image Reference expects multipart/form-data.",
      );
    }

    const form = await request.formData();
    const input = await parseCreateFormData(form, user.id);
    const idempotencyKey = readIdempotencyKey(
      request.headers.get("idempotency-key"),
    );
    const data = await createImageReferenceGenerationForActor(
      createUiActor(user.id),
      input,
      idempotencyKey,
    );
    return NextResponse.json({ data });
  } catch (error) {
    return jsonRouteError(error, "imageReference.generations.create");
  }
}
