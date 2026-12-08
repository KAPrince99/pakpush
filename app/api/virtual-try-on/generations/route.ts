import { NextResponse, type NextRequest } from "next/server";
import { getModelById } from "@/features/models/catalog";
import { CUSTOM_PRODUCT_REF, getProductById } from "@/features/products/catalog";
import { VIRTUAL_TRY_ON_SESSION_TITLE } from "@/features/virtual-try-on/constants";
import { AppError } from "@/lib/errors";
import { jsonRouteError, readIdempotencyKey } from "@/lib/api/route-error";
import { modelUploadSchema } from "@/schemas/models/model-upload.schema";
import {
  createVirtualTryOnGenerationInputSchema,
  type CreateVirtualTryOnGenerationInput,
} from "@/schemas/virtual-try-on/virtual-try-on-generation.schema";
import { createUiActor } from "@/services/actors";
import { createVirtualTryOnGenerationForActor } from "@/services/virtual-try-on-generations/create-virtual-try-on-generation.service";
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

function readSource(form: FormData, key: string): "preset" | "upload" {
  const value = readOptionalString(form, key);
  if (value !== "preset" && value !== "upload") {
    throw AppError.validation(`${key} must be preset or upload.`);
  }
  return value;
}

async function resolveModel(form: FormData, userId: string) {
  const modelSource = readSource(form, "modelSource");
  const modelFile = readOptionalFile(form, "modelFile");
  const modelImageUrlField = readOptionalString(form, "modelImageUrl");
  const modelRefField = readOptionalString(form, "modelRef");

  if (modelSource === "upload") {
    if (modelFile && modelImageUrlField) {
      throw AppError.validation("Send modelFile or modelImageUrl, not both.");
    }
    if (modelFile) {
      const uploaded = await uploadSlotFile(userId, modelFile);
      return {
        modelSource,
        modelRef: uploaded.fileId,
        modelImageUrl: uploaded.publicUrl,
      };
    }
    if (modelImageUrlField) {
      return {
        modelSource,
        modelRef: modelRefField ?? modelImageUrlField,
        modelImageUrl: modelImageUrlField,
      };
    }
    throw AppError.validation("Upload a model photo.");
  }

  if (!modelRefField) {
    throw AppError.validation("Select a model.");
  }
  const model = getModelById(modelRefField);
  if (!model) {
    throw AppError.validation("Selected model was not found.");
  }
  return { modelSource, modelRef: model.id, modelImageUrl: model.imageUrl };
}

async function resolveProduct(form: FormData, userId: string) {
  const productSource = readSource(form, "productSource");
  const productFile = readOptionalFile(form, "productFile");
  const productImageUrlField = readOptionalString(form, "productImageUrl");
  const productRefField = readOptionalString(form, "productRef");

  if (productSource === "upload") {
    if (productFile && productImageUrlField) {
      throw AppError.validation(
        "Send productFile or productImageUrl, not both.",
      );
    }
    if (productFile) {
      const uploaded = await uploadSlotFile(userId, productFile);
      return {
        productSource,
        productRef: CUSTOM_PRODUCT_REF,
        productImageUrl: uploaded.publicUrl,
      };
    }
    if (productImageUrlField) {
      return {
        productSource,
        productRef: CUSTOM_PRODUCT_REF,
        productImageUrl: productImageUrlField,
      };
    }
    throw AppError.validation("Upload a glasses photo.");
  }

  if (!productRefField) {
    throw AppError.validation("Select glasses.");
  }
  const product = getProductById(productRefField);
  if (!product) {
    throw AppError.validation("Selected glasses were not found.");
  }
  return {
    productSource,
    productRef: product.id,
    productImageUrl: product.imageUrl,
  };
}

async function resolveClothingUrl(
  form: FormData,
  userId: string,
): Promise<string | undefined> {
  const file = readOptionalFile(form, "clothingFile");
  const url = readOptionalString(form, "clothingImageUrl");
  if (file && url) {
    throw AppError.validation(
      "Send clothingFile or clothingImageUrl, not both.",
    );
  }
  if (file) {
    return (await uploadSlotFile(userId, file)).publicUrl;
  }
  return url;
}

async function parseCreateFormData(
  form: FormData,
  userId: string,
): Promise<CreateVirtualTryOnGenerationInput> {
  const [model, product, clothingImageUrl] = await Promise.all([
    resolveModel(form, userId),
    resolveProduct(form, userId),
    resolveClothingUrl(form, userId),
  ]);

  return createVirtualTryOnGenerationInputSchema.parse({
    ...model,
    ...product,
    clothingImageUrl,
    projectName:
      readOptionalString(form, "projectName") ?? VIRTUAL_TRY_ON_SESSION_TITLE,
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
        "Create Virtual Try-On expects multipart/form-data.",
      );
    }

    const form = await request.formData();
    const input = await parseCreateFormData(form, user.id);
    const idempotencyKey = readIdempotencyKey(
      request.headers.get("idempotency-key"),
    );
    const data = await createVirtualTryOnGenerationForActor(
      createUiActor(user.id),
      input,
      idempotencyKey,
    );
    return NextResponse.json({ data });
  } catch (error) {
    return jsonRouteError(error, "virtualTryOn.generations.create");
  }
}
