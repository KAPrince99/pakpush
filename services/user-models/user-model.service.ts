import "server-only";

import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AppError, logServerError, toSafeError } from "@/lib/errors";
import {
  getGenerationStoragePath,
  removeGenerationObjects,
  uploadUserModelPreset,
} from "@/services/storage";
import { getModelGenerationById } from "@/services/model-generations";
import {
  addUserModelFromGenerationSchema,
  slugifyModelName,
  type AddUserModelFromGenerationInput,
} from "@/schemas/user-models/user-model.schema";
import type { Actor } from "@/services/actors";
import {
  claimUserModelOperation,
  fingerprintUserModelFromGenerationInput,
  markUserModelOperationFailed,
  markUserModelOperationSucceeded,
} from "@/services/user-models/user-model-operations.service";
import type { UserModel, UserModelInsert } from "@/types/user-model";
import { getModelById } from "@/features/models/catalog";
import { toCatalogModel } from "@/features/models/to-catalog-model";
import type { Model } from "@/features/models/types";

const USER_MODEL_COLUMNS =
  "id, user_id, name, slug, image_url, source_model_generation_id, created_at, updated_at";

export { toCatalogModel };

export async function listUserModelsForUser(
  userId: string,
): Promise<UserModel[]> {
  const supabase = createAdminSupabaseClient();

  const { data, error } = await supabase
    .from("user_models")
    .select(USER_MODEL_COLUMNS)
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    logServerError(error, "userModelService.listUserModelsForUser");
    throw new AppError("Unable to load your models.", "INTERNAL", 500);
  }

  return data ?? [];
}

export async function getUserModelById(
  userId: string,
  modelId: string,
): Promise<UserModel | null> {
  const supabase = createAdminSupabaseClient();

  const { data, error } = await supabase
    .from("user_models")
    .select(USER_MODEL_COLUMNS)
    .eq("user_id", userId)
    .eq("id", modelId)
    .maybeSingle();

  if (error) {
    logServerError(error, "userModelService.getUserModelById");
    throw new AppError("Unable to load model.", "INTERNAL", 500);
  }

  return data;
}

export async function findUserModelBySlug(
  userId: string,
  slug: string,
): Promise<UserModel | null> {
  const supabase = createAdminSupabaseClient();

  const { data, error } = await supabase
    .from("user_models")
    .select(USER_MODEL_COLUMNS)
    .eq("user_id", userId)
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    logServerError(error, "userModelService.findUserModelBySlug");
    throw new AppError("Unable to load model.", "INTERNAL", 500);
  }

  return data;
}

async function loadRemoteImage(url: string): Promise<{
  buffer: Buffer;
  contentType: string;
}> {
  const response = await fetch(url);

  if (!response.ok) {
    throw new AppError("Unable to load generation image.", "INTERNAL", 500);
  }

  const contentType = response.headers.get("content-type") || "image/webp";
  const buffer = Buffer.from(await response.arrayBuffer());

  return { buffer, contentType };
}

export async function addUserModelFromGeneration(
  userId: string,
  input: AddUserModelFromGenerationInput,
): Promise<UserModel> {
  const parsed = addUserModelFromGenerationSchema.parse(input);
  const slug = slugifyModelName(parsed.name);

  if (!slug) {
    throw AppError.validation("Enter a valid model name.");
  }

  const existing = await findUserModelBySlug(userId, slug);

  if (existing) {
    throw AppError.validation(
      `You already have a model named “${existing.name}”. Choose a different name.`,
    );
  }

  const generation = await getModelGenerationById(
    parsed.modelGenerationId,
    userId,
  );

  if (!generation?.output_url || generation.status !== "completed") {
    throw AppError.validation("Only completed generations can be saved as models.");
  }

  const { buffer, contentType } = await loadRemoteImage(generation.output_url);
  const { publicUrl } = await uploadUserModelPreset(userId, slug, buffer, {
    contentType,
  });

  const supabase = createAdminSupabaseClient();
  const payload: UserModelInsert = {
    user_id: userId,
    name: parsed.name.trim(),
    slug,
    image_url: publicUrl,
    source_model_generation_id: generation.id,
  };

  const { data, error } = await supabase
    .from("user_models")
    .insert(payload)
    .select(USER_MODEL_COLUMNS)
    .single();

  if (error) {
    logServerError(error, "userModelService.addUserModelFromGeneration");
    throw new AppError("Unable to add model to your presets.", "INTERNAL", 500);
  }

  return data;
}

export async function deleteUserModel(
  userId: string,
  modelId: string,
): Promise<void> {
  const existing = await getUserModelById(userId, modelId);

  if (!existing) {
    throw AppError.notFound("Model not found.");
  }

  const storagePath = getGenerationStoragePath(existing.image_url);
  if (storagePath) {
    await removeGenerationObjects([storagePath]);
  }

  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("user_models")
    .delete()
    .eq("id", modelId)
    .eq("user_id", userId);

  if (error) {
    logServerError(error, "userModelService.deleteUserModel");
    throw new AppError("Unable to delete model.", "INTERNAL", 500);
  }
}

export async function resolvePresetModel(
  userId: string,
  modelRef: string,
): Promise<Model> {
  const builtIn = getModelById(modelRef);

  if (builtIn) {
    return builtIn;
  }

  const userModel = await getUserModelById(userId, modelRef);

  if (!userModel) {
    throw AppError.validation("Selected model was not found.");
  }

  return toCatalogModel(userModel);
}

async function requireUserModel(
  userId: string,
  modelId: string,
): Promise<UserModel> {
  const model = await getUserModelById(userId, modelId);
  if (!model) {
    throw AppError.notFound("Model not found.");
  }
  return model;
}

export async function listUserModelsForActor(
  actor: Actor,
): Promise<UserModel[]> {
  return listUserModelsForUser(actor.userId);
}

export async function getUserModelForActor(
  actor: Actor,
  modelId: string,
): Promise<UserModel> {
  return requireUserModel(actor.userId, modelId);
}

export async function addUserModelFromGenerationForActor(
  actor: Actor,
  rawInput: AddUserModelFromGenerationInput,
  idempotencyKey: string,
): Promise<UserModel> {
  const key = idempotencyKey.trim();
  if (!key) {
    throw AppError.validation("Idempotency-Key is required.");
  }

  const parsed = addUserModelFromGenerationSchema.parse(rawInput);
  const inputFingerprint = fingerprintUserModelFromGenerationInput(parsed);
  const claim = await claimUserModelOperation({
    actor,
    idempotencyKey: key,
    inputFingerprint,
  });

  if (claim.kind === "replay") {
    return requireUserModel(actor.userId, claim.modelId);
  }

  try {
    const model = await addUserModelFromGeneration(actor.userId, parsed);
    await markUserModelOperationSucceeded({
      operationId: claim.operation.id,
      modelId: model.id,
    });
    return model;
  } catch (error) {
    const safe = toSafeError(error);
    try {
      await markUserModelOperationFailed({
        operationId: claim.operation.id,
        errorCode: safe.code,
        errorMessage: safe.message,
      });
    } catch {
      // Prefer the original save error for the client.
    }
    throw error;
  }
}

export async function deleteUserModelForActor(
  actor: Actor,
  modelId: string,
): Promise<void> {
  return deleteUserModel(actor.userId, modelId);
}
