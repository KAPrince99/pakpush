import "server-only";

import { randomUUID } from "node:crypto";
import { after } from "next/server";
import {
  detectionSliceFromMulti,
} from "@/lib/ai/flat-lay/detection-from-generation";
import { detectFlatLayProducts } from "@/lib/ai/flat-lay/detect-products";
import { createAiObservabilityContext } from "@/lib/ai/posthog-openai";
import { AppError } from "@/lib/errors";
import { getGenerationMode } from "@/lib/generations/mode";
import type { CreateFlatLayGenerationActionInput } from "@/schemas/flat-lay/flat-lay-generation.schema";
import type { FlatLayMultiProductDetection } from "@/schemas/flat-lay/product-detection.schema";
import {
  attachFlatLayGenerationAssets,
  createFlatLayGeneration,
  getFlatLayGenerationById,
  markFlatLayGenerationFailed,
  saveFlatLayGenerationDetection,
  saveFlatLayGenerationMultiDetection,
} from "@/services/flat-lay-generations";
import { processDummyFlatLayGeneration } from "@/services/flat-lay-generations/dummy-flat-lay-generation.service";
import { toFlatLayGenerationView } from "@/services/flat-lay-generations/flat-lay-generation-view";
import { processLiveFlatLayGeneration } from "@/services/flat-lay-generations/live-flat-lay-generation.service";
import { createProject, getProjectById } from "@/services/projects";
import { uploadModelImage } from "@/services/storage";
import {
  assertHasCredits,
  getUserPlan,
  reserveCreditsForGeneration,
} from "@/services/usage";
import {
  creditsPerImage,
  estimateFlatLayCredits,
} from "@/features/usage/credit-costs";
import type {
  FlatLayGeneration,
  FlatLayGenerationErrorCode,
  FlatLayGenerationView,
} from "@/types/flat-lay-generation";

async function uploadImage(userId: string, file: File) {
  const buffer = Buffer.from(await file.arrayBuffer());
  const { publicUrl } = await uploadModelImage(userId, buffer, {
    contentType: file.type || "image/jpeg",
  });

  return publicUrl;
}

async function resolveFlatLayProject(
  userId: string,
  input: { projectId?: string; projectName: string },
) {
  if (input.projectId) {
    const project = await getProjectById(input.projectId, userId);

    if (!project) {
      throw AppError.notFound("Project not found.");
    }

    if (project.tool !== "flat_lay") {
      throw AppError.validation("This project is not a Flat Lay project.");
    }

    return project;
  }

  return createProject(userId, {
    tool: "flat_lay",
    name: input.projectName,
  });
}

async function failJob(
  generationId: string,
  userId: string,
  error: unknown,
  errorCode: FlatLayGenerationErrorCode,
) {
  const fallback =
    errorCode === "upload"
      ? "Unable to upload photos."
      : errorCode === "validation"
        ? "A product image is required."
        : errorCode === "detection"
          ? "Unable to identify the products."
          : "Unable to save generation assets.";
  const message = error instanceof AppError ? error.message : fallback;

  await markFlatLayGenerationFailed(generationId, message, errorCode);

  const failed = await getFlatLayGenerationById(generationId, userId);

  if (!failed) {
    throw error;
  }

  return toFlatLayGenerationView(failed);
}

function scheduleFlatLayJob(generationId: string) {
  if (getGenerationMode() === "dummy") {
    return processDummyFlatLayGeneration(generationId);
  }

  after(() => processLiveFlatLayGeneration(generationId));
  return null;
}

async function resolveMultiDetection(
  userId: string,
  productImageUrls: string[],
  provided?: FlatLayMultiProductDetection,
): Promise<FlatLayMultiProductDetection> {
  if (provided) {
    return provided;
  }

  return detectFlatLayProducts(
    productImageUrls,
    createAiObservabilityContext(userId, randomUUID()),
  );
}

type FlatLayCreateOptions = {
  generationNote?: string | null;
  backgroundPreset?: string | null;
};

async function reserveFlatLayCredits(userId: string, generationId: string) {
  try {
    const billingPlan = await getUserPlan(userId);
    await reserveCreditsForGeneration({
      userId,
      tool: "flat_lay",
      generationId,
      amount: creditsPerImage("flat_lay"),
      billingPlan,
    });
  } catch (error) {
    await markFlatLayGenerationFailed(
      generationId,
      error instanceof AppError ? error.message : "Not enough credits.",
      "validation",
    );
    throw error instanceof AppError
      ? error
      : AppError.validation("Not enough credits.");
  }
}

async function createSingleJob(
  userId: string,
  projectId: string,
  productImageUrls: string[],
  options?: FlatLayCreateOptions,
): Promise<FlatLayGenerationView> {
  const generation = await createFlatLayGeneration(userId, projectId, options);

  let ready: FlatLayGeneration;

  try {
    ready = await attachFlatLayGenerationAssets(
      generation.id,
      {
        productImageUrls,
        outputMode: "single",
      },
      userId,
    );
  } catch (error) {
    return failJob(generation.id, userId, error, "save");
  }

  await reserveFlatLayCredits(userId, ready.id);

  const dummy = await scheduleFlatLayJob(ready.id);
  if (dummy) {
    return toFlatLayGenerationView(dummy);
  }

  return toFlatLayGenerationView(ready);
}

async function createCombinedJob(
  userId: string,
  projectId: string,
  productImageUrls: string[],
  multi: FlatLayMultiProductDetection,
  options?: FlatLayCreateOptions,
): Promise<FlatLayGenerationView> {
  const generation = await createFlatLayGeneration(userId, projectId, options);

  let ready: FlatLayGeneration;

  try {
    ready = await attachFlatLayGenerationAssets(
      generation.id,
      {
        productImageUrls,
        outputMode: "combined",
      },
      userId,
    );
    ready = await saveFlatLayGenerationMultiDetection(ready.id, multi);
  } catch (error) {
    const code =
      error instanceof AppError && error.code === "VALIDATION"
        ? "validation"
        : "save";
    return failJob(generation.id, userId, error, code);
  }

  await reserveFlatLayCredits(userId, ready.id);

  const dummy = await scheduleFlatLayJob(ready.id);
  if (dummy) {
    return toFlatLayGenerationView(dummy);
  }

  return toFlatLayGenerationView(ready);
}

async function createSeparateJobs(
  userId: string,
  projectId: string,
  productImageUrls: string[],
  multi: FlatLayMultiProductDetection,
  batchId: string,
  options?: FlatLayCreateOptions,
): Promise<FlatLayGenerationView> {
  const views: FlatLayGenerationView[] = [];

  for (const [index, url] of productImageUrls.entries()) {
    const generation = await createFlatLayGeneration(userId, projectId, options);
    const slice = detectionSliceFromMulti(multi, index);

    try {
      let ready = await attachFlatLayGenerationAssets(
        generation.id,
        {
          productImageUrls: [url],
          outputMode: "separate",
          batchId,
        },
        userId,
      );
      ready = await saveFlatLayGenerationDetection(ready.id, slice);
      await reserveFlatLayCredits(userId, ready.id);

      const dummy = await scheduleFlatLayJob(ready.id);
      views.push(
        toFlatLayGenerationView(dummy ?? ready),
      );
    } catch (error) {
      await failJob(generation.id, userId, error, "save");
      throw error instanceof AppError
        ? error
        : new AppError("Unable to start separate Flat Lay jobs.", "INTERNAL", 500);
    }
  }

  const first = views[0];
  if (!first) {
    throw AppError.validation("At least two product photos are required.");
  }

  return first;
}

export async function createFlatLayGenerationForUser(
  userId: string,
  parsed: CreateFlatLayGenerationActionInput,
): Promise<FlatLayGenerationView> {
  await assertHasCredits(
    userId,
    estimateFlatLayCredits({
      outputMode: parsed.outputMode,
      productCount: parsed.productFiles.length,
    }),
  );

  const project = await resolveFlatLayProject(userId, parsed);

  let productImageUrls: string[];

  try {
    productImageUrls = await Promise.all(
      parsed.productFiles.map((file) => uploadImage(userId, file)),
    );
  } catch (error) {
    throw error instanceof AppError
      ? error
      : new AppError("Unable to upload photos.", "INTERNAL", 500);
  }

  const options: FlatLayCreateOptions = {
    generationNote: parsed.generationNote?.trim()
      ? parsed.generationNote.trim()
      : null,
    backgroundPreset: parsed.backgroundPreset ?? null,
  };

  if (parsed.outputMode === "single") {
    return createSingleJob(userId, project.id, productImageUrls, options);
  }

  let multi: FlatLayMultiProductDetection;

  try {
    multi = await resolveMultiDetection(
      userId,
      productImageUrls,
      parsed.multiDetection,
    );
  } catch (error) {
    throw error instanceof AppError
      ? error
      : new AppError("Unable to identify the products.", "INTERNAL", 500);
  }

  if (parsed.outputMode === "combined") {
    return createCombinedJob(
      userId,
      project.id,
      productImageUrls,
      multi,
      options,
    );
  }

  const batchId = parsed.batchId ?? randomUUID();
  return createSeparateJobs(
    userId,
    project.id,
    productImageUrls,
    multi,
    batchId,
    options,
  );
}
