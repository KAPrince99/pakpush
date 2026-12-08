import "server-only";

import type { CreditImageSlot, CreditTool } from "@/features/usage/constants";
import { logServerError } from "@/lib/errors";
import { getGenerationMode } from "@/lib/generations/mode";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  markPendingCreditChargeCancelled,
  markPendingCreditChargeCharged,
  releaseGenerationReservation,
  settleGenerationSlot,
} from "@/services/usage/credit.service";

const RECONCILE_GENERATION_LIMIT = 100;

export type ReconcileUnchargedResult = {
  attempted: number;
  charged: number;
  pending: number;
  cancelled: number;
};

type UnchargedSlot = {
  userId: string;
  tool: CreditTool;
  generationId: string;
  imageSlot: CreditImageSlot;
  amount: number;
};

function slotKey(slot: UnchargedSlot) {
  return `${slot.generationId}:${slot.tool}:${slot.imageSlot}`;
}

/**
 * Only pending outbox rows are reconciled.
 * Never invents new reservations for historical outputs.
 */
async function listPendingOutboxSlots(
  userId?: string,
): Promise<UnchargedSlot[]> {
  const supabase = createAdminSupabaseClient();
  let query = supabase
    .from("user_credit_charge_outbox")
    .select("user_id, generation_id, tool, image_slot, amount")
    .eq("status", "pending")
    .order("created_at", { ascending: true })
    .limit(RECONCILE_GENERATION_LIMIT);

  if (userId) {
    query = query.eq("user_id", userId);
  }

  const { data, error } = await query;
  if (error) {
    logServerError(error, "reconcileCredits.listPendingOutbox");
    return [];
  }

  return (data ?? []).flatMap((row) => {
    if (
      row.tool !== "flat_lay" &&
      row.tool !== "on_model" &&
      row.tool !== "image_reference" &&
      row.tool !== "ai_caption" &&
      row.tool !== "virtual_try_on"
    ) {
      return [];
    }
    if (
      row.image_slot !== "output" &&
      row.image_slot !== "front" &&
      row.image_slot !== "back"
    ) {
      return [];
    }
    return [
      {
        userId: row.user_id,
        tool: row.tool,
        generationId: row.generation_id,
        imageSlot: row.image_slot,
        amount: row.amount,
      },
    ];
  });
}

async function filterUnchargedSlots(
  slots: UnchargedSlot[],
): Promise<UnchargedSlot[]> {
  if (slots.length === 0) {
    return [];
  }

  const supabase = createAdminSupabaseClient();
  const generationIds = [...new Set(slots.map((slot) => slot.generationId))];

  const { data, error } = await supabase
    .from("user_credit_ledger")
    .select("generation_id, tool, image_slot")
    .eq("reason", "generation_spend")
    .in("generation_id", generationIds);

  if (error) {
    logServerError(error, "reconcileCredits.filterUncharged");
    return slots;
  }

  const charged = new Set(
    (data ?? []).map(
      (row) => `${row.generation_id}:${row.tool}:${row.image_slot}`,
    ),
  );

  return slots.filter((slot) => !charged.has(slotKey(slot)));
}

async function chargeUnchargedSlot(
  slot: UnchargedSlot,
): Promise<"charged" | "pending" | "cancelled"> {
  const result = await settleGenerationSlot({
    userId: slot.userId,
    tool: slot.tool,
    generationId: slot.generationId,
    imageSlot: slot.imageSlot,
    amount: slot.amount,
    note: "Reconciled successful output",
  });

  if (result.ok) {
    await markPendingCreditChargeCharged({
      generationId: slot.generationId,
      tool: slot.tool,
      imageSlot: slot.imageSlot,
    });
    try {
      await releaseGenerationReservation({
        userId: slot.userId,
        tool: slot.tool,
        generationId: slot.generationId,
        note: "Reconcile release remainder",
      });
    } catch (error) {
      logServerError(error, "reconcileCredits.releaseAfterSettle");
    }
    return "charged";
  }

  // No open reservation — do not invent a new hold for historical/orphan rows.
  if (result.reason.includes("reservation_missing")) {
    await markPendingCreditChargeCancelled({
      generationId: slot.generationId,
      tool: slot.tool,
      imageSlot: slot.imageSlot,
      error: "reservation_missing",
    });
    return "cancelled";
  }

  return "pending";
}

/**
 * Retry pending outbox settles against existing reservations only.
 * Safe to call repeatedly — settle is idempotent per generation/tool/slot.
 */
export async function reconcileUnchargedOutputs(
  userId?: string,
): Promise<ReconcileUnchargedResult> {
  if (getGenerationMode() === "dummy") {
    return { attempted: 0, charged: 0, pending: 0, cancelled: 0 };
  }

  const pendingOutbox = await listPendingOutboxSlots(userId);
  const uncharged = await filterUnchargedSlots(pendingOutbox);
  let charged = 0;
  let pending = 0;
  let cancelled = 0;

  for (const slot of uncharged) {
    try {
      const outcome = await chargeUnchargedSlot(slot);
      if (outcome === "charged") {
        charged += 1;
      } else if (outcome === "cancelled") {
        cancelled += 1;
      } else {
        pending += 1;
      }
    } catch (error) {
      pending += 1;
      logServerError(error, "reconcileCredits.chargeSlot");
    }
  }

  return {
    attempted: uncharged.length,
    charged,
    pending,
    cancelled,
  };
}
