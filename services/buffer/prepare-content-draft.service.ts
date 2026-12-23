import "server-only";

import { AppError, logServerError } from "@/lib/errors";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  prepareContentDraftChannelsSchema,
  prepareContentDraftSchema,
  type PrepareContentDraft,
  type SavePrepareContentDraftInput,
} from "@/schemas/buffer/prepare-content-draft.schema";
import type { Actor } from "@/services/actors";
import type { Json } from "@/types/database";

type DraftRow = {
  id: string;
  user_id: string;
  status: "draft";
  selected_channel_ids: string[];
  edit_separately: boolean;
  channels: Json;
  product_id: string | null;
  created_at: string;
  updated_at: string;
};

function toDraft(row: DraftRow): PrepareContentDraft {
  const channels = prepareContentDraftChannelsSchema.parse(row.channels);
  return prepareContentDraftSchema.parse({
    id: row.id,
    userId: row.user_id,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    selectedChannelIds: row.selected_channel_ids,
    editSeparately: row.edit_separately,
    channels,
    productId: row.product_id,
  });
}

export async function savePrepareContentDraftForActor(
  actor: Actor,
  input: SavePrepareContentDraftInput,
): Promise<PrepareContentDraft> {
  return savePrepareContentDraft(actor.userId, input);
}

export async function savePrepareContentDraft(
  userId: string,
  input: SavePrepareContentDraftInput,
): Promise<PrepareContentDraft> {
  const supabase = createAdminSupabaseClient();
  const channelsJson = input.channels as unknown as Json;
  const productId = input.productId ?? null;

  if (input.id) {
    const { data, error } = await supabase
      .from("prepare_content_drafts")
      .update({
        selected_channel_ids: input.selectedChannelIds,
        edit_separately: input.editSeparately,
        channels: channelsJson,
        product_id: productId,
        updated_at: new Date().toISOString(),
      })
      .eq("id", input.id)
      .eq("user_id", userId)
      .select(
        "id, user_id, status, selected_channel_ids, edit_separately, channels, product_id, created_at, updated_at",
      )
      .maybeSingle();

    if (error) {
      logServerError(error, "prepareContentDraft.save.update");
      throw new AppError("Unable to save that draft.", "INTERNAL", 500);
    }

    if (!data) {
      throw AppError.validation("That draft is no longer available.");
    }

    return toDraft(data as DraftRow);
  }

  const { data, error } = await supabase
    .from("prepare_content_drafts")
    .insert({
      user_id: userId,
      status: "draft",
      selected_channel_ids: input.selectedChannelIds,
      edit_separately: input.editSeparately,
      channels: channelsJson,
      product_id: productId,
    })
    .select(
      "id, user_id, status, selected_channel_ids, edit_separately, channels, product_id, created_at, updated_at",
    )
    .single();

  if (error || !data) {
    logServerError(error, "prepareContentDraft.save.insert");
    throw new AppError("Unable to save that draft.", "INTERNAL", 500);
  }

  return toDraft(data as DraftRow);
}

export async function listPrepareContentDrafts(
  userId: string,
): Promise<PrepareContentDraft[]> {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("prepare_content_drafts")
    .select(
      "id, user_id, status, selected_channel_ids, edit_separately, channels, product_id, created_at, updated_at",
    )
    .eq("user_id", userId)
    .eq("status", "draft")
    .order("updated_at", { ascending: false });

  if (error) {
    logServerError(error, "prepareContentDraft.list");
    throw new AppError("Unable to load drafts.", "INTERNAL", 500);
  }

  return (data ?? []).map((row) => toDraft(row as DraftRow));
}

export async function readPrepareContentDraftForActor(
  actor: Actor,
  draftId: string,
): Promise<PrepareContentDraft> {
  return readPrepareContentDraft(actor.userId, draftId);
}

export async function readPrepareContentDraft(
  userId: string,
  draftId: string,
): Promise<PrepareContentDraft> {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("prepare_content_drafts")
    .select(
      "id, user_id, status, selected_channel_ids, edit_separately, channels, product_id, created_at, updated_at",
    )
    .eq("user_id", userId)
    .eq("id", draftId)
    .maybeSingle();

  if (error) {
    logServerError(error, "prepareContentDraft.read");
    throw new AppError("Unable to load that draft.", "INTERNAL", 500);
  }

  if (!data) {
    throw AppError.validation("That draft is no longer available.");
  }

  return toDraft(data as DraftRow);
}

export async function deletePrepareContentDraft(
  userId: string,
  draftId: string,
): Promise<void> {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("prepare_content_drafts")
    .delete()
    .eq("user_id", userId)
    .eq("id", draftId)
    .select("id")
    .maybeSingle();

  if (error) {
    logServerError(error, "prepareContentDraft.delete");
    throw new AppError("Unable to delete that draft.", "INTERNAL", 500);
  }

  if (!data) {
    throw AppError.validation("That draft is no longer available.");
  }
}
