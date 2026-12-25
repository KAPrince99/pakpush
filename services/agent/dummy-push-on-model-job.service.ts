import "server-only";

import { after } from "next/server";
import {
  AGENT_PUSH_DUMMY_LOOK_URL,
  AGENT_PUSH_DUMMY_TIMING,
  agentPushDummyWaitMs,
} from "@/lib/agent/push-dummy-mode";
import { AppError, logServerError } from "@/lib/errors";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { Actor } from "@/services/actors";
import {
  nowIso,
  ON_MODEL_GENERATION_COLUMNS,
} from "@/services/on-model-generations/on-model-generation-shared";
import {
  createOnModelGeneration,
  updateOnModelGeneration,
} from "@/services/on-model-generations/on-model-generation-write.service";

async function waitForDummyPush(ms: number) {
  const waitMs = agentPushDummyWaitMs(ms);
  if (waitMs <= 0) {
    return;
  }
  await new Promise((resolve) => setTimeout(resolve, waitMs));
}

async function attachDummyPushAssets(generationId: string) {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("on_model_generations")
    .update({
      model_source: "preset",
      model_ref: "amani",
      model_image_url: "/models/Amani.png",
      top_front_url: AGENT_PUSH_DUMMY_LOOK_URL,
      status: "processing",
      stage: "generating",
      error: null,
      error_code: null,
      completed_at: null,
      updated_at: nowIso(),
    })
    .eq("id", generationId)
    .select(ON_MODEL_GENERATION_COLUMNS)
    .single();

  if (error || !data) {
    logServerError(error, "dummyPushOnModelJob.attachAssets");
    throw new AppError("Unable to start the dummy look.", "INTERNAL", 500);
  }

  return data;
}

export async function startDummyPushOnModelJob(actor: Actor) {
  const generation = await createOnModelGeneration(actor.userId);
  const ready = await attachDummyPushAssets(generation.id);
  return {
    jobId: ready.id,
    status: ready.status,
  };
}

export async function processDummyPushOnModelJob(generationId: string) {
  try {
    await waitForDummyPush(AGENT_PUSH_DUMMY_TIMING.generationMs);
    return updateOnModelGeneration(generationId, {
      status: "completed",
      stage: "saving",
      output_url: AGENT_PUSH_DUMMY_LOOK_URL,
      error: null,
      error_code: null,
      completed_at: nowIso(),
    });
  } catch (error) {
    logServerError(error, "dummyPushOnModelJob.process");
    const message =
      error instanceof Error
        ? error.message
        : "Dummy generation failed unexpectedly.";
    return updateOnModelGeneration(generationId, {
      status: "failed",
      error: message,
      error_code: "provider",
    });
  }
}

export function scheduleDummyPushOnModelJob(generationId: string) {
  after(() => processDummyPushOnModelJob(generationId));
}
