import "server-only";

import { getModelById } from "@/features/models/catalog";
import { CUSTOM_PRODUCT_REF, getProductById } from "@/features/products/catalog";
import {
  creditsPerImage,
  estimateVirtualTryOnCredits,
} from "@/features/usage/credit-costs";
import { AppError, toSafeError } from "@/lib/errors";
import {
  createVirtualTryOnGenerationInputSchema,
  type AttachVirtualTryOnGenerationAssetsInput,
  type CreateVirtualTryOnGenerationInput,
} from "@/schemas/virtual-try-on/virtual-try-on-generation.schema";
import type { Actor } from "@/services/actors";
import {
  claimVirtualTryOnOperation,
  fingerprintVirtualTryOnCreateInput,
  markVirtualTryOnOperationFailed,
  markVirtualTryOnOperationSucceeded,
} from "@/services/virtual-try-on-generations/virtual-try-on-operations.service";
import { getVirtualTryOnGenerationById } from "@/services/virtual-try-on-generations/virtual-try-on-generation-read.service";
import { toVirtualTryOnGenerationView } from "@/services/virtual-try-on-generations/virtual-try-on-generation-view";
import {
  attachVirtualTryOnGenerationAssets,
  createVirtualTryOnGeneration,
  markVirtualTryOnGenerationFailed,
  markVirtualTryOnGenerationGenerating,
} from "@/services/virtual-try-on-generations/virtual-try-on-generation-write.service";
import { scheduleVirtualTryOnJob } from "@/services/virtual-try-on-generations/schedule-virtual-try-on-job";
import { createProject, getProjectById } from "@/services/projects";
import {
  assertHasCredits,
  getUserPlan,
  reserveCreditsForGeneration,
} from "@/services/usage";
import type {
  VirtualTryOnGeneration,
  VirtualTryOnGenerationErrorCode,
  VirtualTryOnGenerationView,
} from "@/types/virtual-try-on-generation";

async function resolveVirtualTryOnProject(
  userId: string,
  input: { projectId?: string; projectName: string },
) {
  if (input.projectId) {
    const project = await getProjectById(input.projectId, userId);

    if (!project) {
      throw AppError.notFound("Project not found.");
    }

    if (project.tool !== "virtual_try_on") {
      throw AppError.validation(
        "This project is not a Virtual Try-On project.",
      );
    }

    return project;
  }

  return createProject(userId, {
    tool: "virtual_try_on",
    name: input.projectName,
  });
}

/** Presets always use catalog assets; only uploads keep caller URLs. */
function resolveGenerationAssets(
  parsed: CreateVirtualTryOnGenerationInput,
): AttachVirtualTryOnGenerationAssetsInput {
  let modelRef = parsed.modelRef;
  let modelImageUrl = parsed.modelImageUrl;

  if (parsed.modelSource === "preset") {
    const model = getModelById(parsed.modelRef);
    if (!model) {
      throw AppError.validation("Selected model was not found.");
    }
    modelRef = model.id;
    modelImageUrl = model.imageUrl;
  }

  let productRef = CUSTOM_PRODUCT_REF;
  let productImageUrl = parsed.productImageUrl;

  if (parsed.productSource === "preset") {
    const product = getProductById(parsed.productRef);
    if (!product) {
      throw AppError.validation("Selected glasses were not found.");
    }
    productRef = product.id;
    productImageUrl = product.imageUrl;
  }

  return {
    modelSource: parsed.modelSource,
    modelRef,
    modelImageUrl,
    productSource: parsed.productSource,
    productRef,
    productImageUrl,
    ...(parsed.clothingImageUrl
      ? { clothingImageUrl: parsed.clothingImageUrl }
      : {}),
  };
}

async function failJob(
  generationId: string,
  userId: string,
  error: unknown,
  errorCode: VirtualTryOnGenerationErrorCode,
) {
  const fallback =
    errorCode === "upload"
      ? "Unable to upload photos."
      : errorCode === "validation"
        ? "A model and glasses are required."
        : "Unable to save generation assets.";
  const message = error instanceof AppError ? error.message : fallback;

  await markVirtualTryOnGenerationFailed(generationId, message, errorCode);

  const failed = await getVirtualTryOnGenerationById(generationId, userId);

  if (!failed) {
    throw error;
  }

  return toVirtualTryOnGenerationView(failed);
}

async function runCreateVirtualTryOnGeneration(
  userId: string,
  parsed: CreateVirtualTryOnGenerationInput,
): Promise<VirtualTryOnGenerationView> {
  const assets = resolveGenerationAssets(parsed);

  await assertHasCredits(userId, estimateVirtualTryOnCredits());

  const project = await resolveVirtualTryOnProject(userId, parsed);
  const generation = await createVirtualTryOnGeneration(userId, project.id, {
    generationNote: parsed.generationNote?.trim()
      ? parsed.generationNote.trim()
      : null,
  });

  try {
    const billingPlan = await getUserPlan(userId);
    await reserveCreditsForGeneration({
      userId,
      tool: "virtual_try_on",
      generationId: generation.id,
      amount: creditsPerImage("virtual_try_on"),
      billingPlan,
    });
  } catch (error) {
    return failJob(
      generation.id,
      userId,
      error instanceof AppError
        ? error
        : AppError.validation("Not enough credits."),
      "validation",
    );
  }

  let ready: VirtualTryOnGeneration;

  try {
    ready = await attachVirtualTryOnGenerationAssets(
      generation.id,
      assets,
      userId,
    );
  } catch (error) {
    return failJob(generation.id, userId, error, "save");
  }

  try {
    ready = await markVirtualTryOnGenerationGenerating(ready.id);
  } catch (error) {
    return failJob(generation.id, userId, error, "validation");
  }

  const dummy = await scheduleVirtualTryOnJob(ready.id);
  if (dummy) {
    return toVirtualTryOnGenerationView(dummy);
  }

  return toVirtualTryOnGenerationView(ready);
}

async function loadGenerationView(
  userId: string,
  generationId: string,
): Promise<VirtualTryOnGenerationView> {
  const generation = await getVirtualTryOnGenerationById(generationId, userId);
  if (!generation) {
    throw AppError.notFound("Generation not found.");
  }
  return toVirtualTryOnGenerationView(generation);
}

export async function createVirtualTryOnGenerationForActor(
  actor: Actor,
  rawInput: CreateVirtualTryOnGenerationInput,
  idempotencyKey: string,
): Promise<VirtualTryOnGenerationView> {
  const key = idempotencyKey.trim();
  if (!key) {
    throw AppError.validation("Idempotency-Key is required.");
  }

  const parsed = createVirtualTryOnGenerationInputSchema.parse(rawInput);
  const inputFingerprint = fingerprintVirtualTryOnCreateInput(parsed);
  const claim = await claimVirtualTryOnOperation({
    actor,
    idempotencyKey: key,
    inputFingerprint,
    kind: "create",
  });

  if (claim.kind === "replay") {
    return loadGenerationView(actor.userId, claim.generationId);
  }

  try {
    const view = await runCreateVirtualTryOnGeneration(actor.userId, parsed);
    await markVirtualTryOnOperationSucceeded({
      operationId: claim.operation.id,
      generationId: view.id,
    });
    return view;
  } catch (error) {
    const safe = toSafeError(error);
    try {
      await markVirtualTryOnOperationFailed({
        operationId: claim.operation.id,
        errorCode: safe.code,
        errorMessage: safe.message,
      });
    } catch {
      // Prefer the original create error for the client.
    }
    throw error;
  }
}
