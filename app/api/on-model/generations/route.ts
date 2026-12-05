import { NextResponse, type NextRequest } from "next/server";
import { getModelById } from "@/features/models/catalog";
import { ON_MODEL_SESSION_TITLE } from "@/features/on-model/constants";
import { AppError } from "@/lib/errors";
import { jsonRouteError, readIdempotencyKey } from "@/lib/api/route-error";
import { modelUploadSchema } from "@/schemas/models/model-upload.schema";
import {
  createOnModelGenerationInputSchema,
  type CreateOnModelGenerationInput,
} from "@/schemas/on-model/on-model-generation.schema";
import { createUiActor } from "@/services/actors";
import { createOnModelGenerationForActor } from "@/services/on-model-generations/create-on-model-generation.service";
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
): Promise<CreateOnModelGenerationInput> {
  const modelSource = readOptionalString(form, "modelSource");
  if (modelSource !== "preset" && modelSource !== "upload") {
    throw AppError.validation("modelSource must be preset or upload.");
  }

  const modelFile = readOptionalFile(form, "modelFile");
  const modelImageUrlField = readOptionalString(form, "modelImageUrl");
  const modelRefField = readOptionalString(form, "modelRef");

  let modelRef: string;
  let modelImageUrl: string;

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
      throw AppError.validation("Upload a model photo.");
    }
  } else {
    if (!modelRefField) {
      throw AppError.validation("Select a model.");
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

  const [
    topFrontUrl,
    bottomFrontUrl,
    topBackUrl,
    bottomBackUrl,
  ] = await Promise.all([
    resolveSlotUrl({
      userId,
      file: readOptionalFile(form, "topFrontFile"),
      url: readOptionalString(form, "topFrontUrl"),
      label: "topFront",
    }),
    resolveSlotUrl({
      userId,
      file: readOptionalFile(form, "bottomFrontFile"),
      url: readOptionalString(form, "bottomFrontUrl"),
      label: "bottomFront",
    }),
    resolveSlotUrl({
      userId,
      file: readOptionalFile(form, "topBackFile"),
      url: readOptionalString(form, "topBackUrl"),
      label: "topBack",
    }),
    resolveSlotUrl({
      userId,
      file: readOptionalFile(form, "bottomBackFile"),
      url: readOptionalString(form, "bottomBackUrl"),
      label: "bottomBack",
    }),
  ]);

  return createOnModelGenerationInputSchema.parse({
    modelSource,
    modelRef,
    modelImageUrl,
    topFrontUrl,
    bottomFrontUrl,
    topBackUrl,
    bottomBackUrl,
    projectName:
      readOptionalString(form, "projectName") ?? ON_MODEL_SESSION_TITLE,
    projectId: readOptionalString(form, "projectId"),
    outputChoice: readOptionalString(form, "outputChoice") ?? "front",
    generationNote: readOptionalString(form, "generationNote"),
    backgroundPreset: readOptionalString(form, "backgroundPreset"),
    backgroundSceneId: readOptionalString(form, "backgroundSceneId"),
  });
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireCurrentUser();
    const contentType = request.headers.get("content-type") ?? "";
    if (!contentType.includes("multipart/form-data")) {
      throw AppError.validation(
        "Create On-Model expects multipart/form-data.",
      );
    }

    const form = await request.formData();
    const input = await parseCreateFormData(form, user.id);
    const idempotencyKey = readIdempotencyKey(
      request.headers.get("idempotency-key"),
    );
    const data = await createOnModelGenerationForActor(
      createUiActor(user.id),
      input,
      idempotencyKey,
    );
    return NextResponse.json({ data });
  } catch (error) {
    return jsonRouteError(error, "onModel.generations.create");
  }
}
