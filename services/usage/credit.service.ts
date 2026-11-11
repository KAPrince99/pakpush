import "server-only";

import {
  CREDITS_PER_IMAGE,
  FREE_MONTHLY_CREDITS,
  STARTER_CREDIT_BALANCE,
  type CreditImageSlot,
  type CreditTool,
  type UsagePeriod,
  type UserPlan,
} from "@/features/usage/constants";
import { getUsagePeriodRange, getUtcMonthKey } from "@/features/usage/period";
import type {
  CreditAdjustReason,
  CreditAdjustResult,
  CreditLedgerEntry,
  CreditLedgerReason,
  CreditReservation,
  CreditWallet,
  PendingCreditCharge,
  ReleaseReservationResult,
  SettleSlotResult,
  UsageSummary,
} from "@/features/usage/types";
import { AppError, logServerError } from "@/lib/errors";
import { getGenerationMode } from "@/lib/generations/mode";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

const LEDGER_COLUMNS =
  "id, user_id, delta, balance_after, reason, tool, generation_id, image_slot, note, period_key, actor_id, created_at";

const LEDGER_REASONS: readonly CreditLedgerReason[] = [
  "starter_grant",
  "monthly_reset",
  "reservation_hold",
  "reservation_release",
  "generation_spend",
  "adjustment",
  "refund",
] as const;

function toWallet(row: {
  balance: number;
  period_key: string | null;
  updated_at?: string | null;
} | null): CreditWallet {
  if (!row) {
    return { balance: 0, updatedAt: null, periodKey: null };
  }

  return {
    balance: row.balance,
    updatedAt: row.updated_at ?? null,
    periodKey: row.period_key,
  };
}

function toLedgerEntry(row: {
  id: string;
  delta: number;
  balance_after: number;
  reason: string;
  tool: string | null;
  generation_id: string | null;
  image_slot: string | null;
  note: string | null;
  period_key?: string | null;
  actor_id?: string | null;
  created_at: string;
}): CreditLedgerEntry {
  const reason = LEDGER_REASONS.includes(row.reason as CreditLedgerReason)
    ? (row.reason as CreditLedgerReason)
    : "generation_spend";

  return {
    id: row.id,
    delta: row.delta,
    balanceAfter: row.balance_after,
    reason,
    tool: (row.tool as CreditTool | null) ?? null,
    generationId: row.generation_id,
    imageSlot: row.image_slot,
    note: row.note,
    periodKey: row.period_key ?? null,
    actorId: row.actor_id ?? null,
    createdAt: row.created_at,
  };
}

function rpcErrorMessage(error: { message?: string } | null | undefined) {
  return error?.message ?? "Unknown credit RPC error";
}

function isRpcError(error: { message?: string } | null | undefined, code: string) {
  return rpcErrorMessage(error).includes(code);
}

export async function getUserPlan(userId: string): Promise<UserPlan> {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("users")
    .select("plan")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    logServerError(error, "creditService.getUserPlan");
    throw new AppError("Unable to load plan.", "INTERNAL", 500);
  }

  // Never assume Pro on lookup failure/missing row.
  return data?.plan === "pro" ? "pro" : "free";
}

export async function ensureCreditWallet(
  userId: string,
  now = new Date(),
): Promise<CreditWallet> {
  const supabase = createAdminSupabaseClient();
  const periodKey = getUtcMonthKey(now);

  const { data: ensured, error: ensureError } = await supabase.rpc(
    "ensure_credit_wallet",
    {
      p_user_id: userId,
      p_period_key: periodKey,
      p_starter_amount: STARTER_CREDIT_BALANCE,
    },
  );

  if (ensureError) {
    logServerError(ensureError, "creditService.ensureCreditWallet.ensure");
    throw new AppError("Unable to create credit wallet.", "INTERNAL", 500);
  }

  const { data: periodRows, error: periodError } = await supabase.rpc(
    "ensure_credit_period",
    {
      p_user_id: userId,
      p_period_key: periodKey,
      p_monthly_amount: FREE_MONTHLY_CREDITS,
    },
  );

  if (periodError) {
    logServerError(periodError, "creditService.ensureCreditWallet.period");
    throw new AppError("Unable to load credits.", "INTERNAL", 500);
  }

  const periodRow = Array.isArray(periodRows) ? periodRows[0] : periodRows;
  if (periodRow && typeof periodRow.balance === "number") {
    return {
      balance: periodRow.balance,
      periodKey: periodRow.period_key ?? periodKey,
      updatedAt: now.toISOString(),
    };
  }

  const ensuredRow = Array.isArray(ensured) ? ensured[0] : ensured;
  if (ensuredRow && typeof ensuredRow.balance === "number") {
    return {
      balance: ensuredRow.balance,
      periodKey: ensuredRow.period_key ?? periodKey,
      updatedAt: now.toISOString(),
    };
  }

  const { data: wallet, error: readError } = await supabase
    .from("user_credit_wallets")
    .select("balance, period_key, updated_at")
    .eq("user_id", userId)
    .maybeSingle();

  if (readError || !wallet) {
    logServerError(readError, "creditService.ensureCreditWallet.read");
    throw new AppError("Unable to load credits.", "INTERNAL", 500);
  }

  return toWallet(wallet);
}

export async function assertHasCredits(
  userId: string,
  amount: number,
): Promise<CreditWallet> {
  const wallet = await ensureCreditWallet(userId);

  // Dummy pipeline is for local checks — never gate credits.
  if (getGenerationMode() === "dummy") {
    return wallet;
  }

  const plan = await getUserPlan(userId);
  if (plan === "pro") {
    return wallet;
  }

  if (wallet.balance < amount) {
    throw AppError.validation(
      `Not enough credits. This needs ${amount} credit${amount === 1 ? "" : "s"}, and you have ${wallet.balance}.`,
    );
  }

  return wallet;
}

export async function reserveCreditsForGeneration(input: {
  userId: string;
  tool: CreditTool;
  generationId: string;
  amount: number;
  billingPlan?: UserPlan;
  note?: string | null;
  now?: Date;
}): Promise<CreditReservation> {
  const now = input.now ?? new Date();
  const periodKey = getUtcMonthKey(now);
  const billingPlan = input.billingPlan ?? (await getUserPlan(input.userId));

  // Dummy: no hold — return a synthetic reservation for callers.
  if (getGenerationMode() === "dummy") {
    const wallet = await ensureCreditWallet(input.userId, now);
    return {
      id: `dummy-${input.generationId}`,
      generationId: input.generationId,
      tool: input.tool,
      amountReserved: 0,
      amountSettled: 0,
      billingPlan,
      availableBalance: wallet.balance,
      alreadyReserved: false,
    };
  }

  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase.rpc("reserve_user_credits", {
    p_user_id: input.userId,
    p_amount: billingPlan === "pro" ? 0 : input.amount,
    p_tool: input.tool,
    p_generation_id: input.generationId,
    p_billing_plan: billingPlan,
    p_period_key: periodKey,
    p_note: input.note ?? null,
  });

  if (error) {
    if (isRpcError(error, "insufficient_credits")) {
      const wallet = await ensureCreditWallet(input.userId, now);
      throw AppError.validation(
        `Not enough credits. This needs ${input.amount} credit${input.amount === 1 ? "" : "s"}, and you have ${wallet.balance}.`,
      );
    }
    logServerError(error, "creditService.reserveCreditsForGeneration");
    throw new AppError("Unable to reserve credits.", "INTERNAL", 500);
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row?.reservation_id) {
    throw new AppError("Unable to reserve credits.", "INTERNAL", 500);
  }

  return {
    id: row.reservation_id,
    generationId: input.generationId,
    tool: input.tool,
    amountReserved: row.amount_reserved ?? 0,
    amountSettled: 0,
    billingPlan: row.billing_plan === "pro" ? "pro" : "free",
    availableBalance: row.available_balance ?? 0,
    alreadyReserved: Boolean(row.already_reserved),
  };
}

export async function recordPendingCreditCharge(
  input: PendingCreditCharge,
): Promise<void> {
  const supabase = createAdminSupabaseClient();
  const now = new Date().toISOString();

  const { error } = await supabase.from("user_credit_charge_outbox").upsert(
    {
      user_id: input.userId,
      generation_id: input.generationId,
      tool: input.tool,
      image_slot: input.imageSlot,
      amount: input.amount,
      error: input.error,
      status: "pending",
      updated_at: now,
    },
    { onConflict: "generation_id,tool,image_slot" },
  );

  if (error) {
    logServerError(error, "creditService.recordPendingCreditCharge");
  }
}

export async function markPendingCreditChargeCharged(input: {
  generationId: string;
  tool: CreditTool;
  imageSlot: CreditImageSlot;
}): Promise<void> {
  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("user_credit_charge_outbox")
    .update({
      status: "charged",
      updated_at: new Date().toISOString(),
      error: null,
    })
    .eq("generation_id", input.generationId)
    .eq("tool", input.tool)
    .eq("image_slot", input.imageSlot)
    .eq("status", "pending");

  if (error) {
    logServerError(error, "creditService.markPendingCreditChargeCharged");
  }
}

export async function markPendingCreditChargeCancelled(input: {
  generationId: string;
  tool: CreditTool;
  imageSlot: CreditImageSlot;
  error?: string | null;
}): Promise<void> {
  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("user_credit_charge_outbox")
    .update({
      status: "cancelled",
      error: input.error ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq("generation_id", input.generationId)
    .eq("tool", input.tool)
    .eq("image_slot", input.imageSlot)
    .eq("status", "pending");

  if (error) {
    logServerError(error, "creditService.markPendingCreditChargeCancelled");
  }
}

export async function settleGenerationSlot(input: {
  userId: string;
  tool: CreditTool;
  generationId: string;
  imageSlot: CreditImageSlot;
  amount?: number;
  note?: string | null;
}): Promise<SettleSlotResult> {
  if (getGenerationMode() === "dummy") {
    return {
      ok: true,
      alreadySettled: false,
      reservationId: null,
      availableBalance: (await ensureCreditWallet(input.userId)).balance,
      status: "settled",
    };
  }

  const amount = input.amount ?? CREDITS_PER_IMAGE[input.tool];
  const supabase = createAdminSupabaseClient();

  const { data, error } = await supabase.rpc("settle_reservation_slot", {
    p_user_id: input.userId,
    p_generation_id: input.generationId,
    p_tool: input.tool,
    p_image_slot: input.imageSlot,
    p_slot_amount: amount,
    p_note: input.note ?? null,
  });

  if (error) {
    logServerError(error, "creditService.settleGenerationSlot");
    await recordPendingCreditCharge({
      userId: input.userId,
      tool: input.tool,
      generationId: input.generationId,
      imageSlot: input.imageSlot,
      amount,
      error: rpcErrorMessage(error),
    });
    return {
      ok: false,
      pending: true,
      reason: rpcErrorMessage(error),
    };
  }

  const row = Array.isArray(data) ? data[0] : data;
  await markPendingCreditChargeCharged({
    generationId: input.generationId,
    tool: input.tool,
    imageSlot: input.imageSlot,
  });

  return {
    ok: true,
    alreadySettled: Boolean(row?.already_settled),
    reservationId: row?.reservation_id ?? null,
    availableBalance: row?.available_balance ?? 0,
    status: row?.status ?? "settled",
  };
}

export async function releaseGenerationReservation(input: {
  userId: string;
  tool: CreditTool;
  generationId: string;
  note?: string | null;
}): Promise<ReleaseReservationResult> {
  if (getGenerationMode() === "dummy") {
    const wallet = await ensureCreditWallet(input.userId);
    return {
      reservationId: null,
      availableBalance: wallet.balance,
      amountReleased: 0,
      alreadyReleased: true,
      status: "released",
    };
  }

  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase.rpc("release_reservation", {
    p_user_id: input.userId,
    p_generation_id: input.generationId,
    p_tool: input.tool,
    p_note: input.note ?? null,
  });

  if (error) {
    logServerError(error, "creditService.releaseGenerationReservation");
    throw new AppError("Unable to release credit reservation.", "INTERNAL", 500);
  }

  const row = Array.isArray(data) ? data[0] : data;
  return {
    reservationId: row?.reservation_id ?? null,
    availableBalance: row?.available_balance ?? 0,
    amountReleased: row?.amount_released ?? 0,
    alreadyReleased: Boolean(row?.already_released),
    status: row?.status ?? "released",
  };
}

/**
 * Settle a successful output against the reservation plan snapshot.
 * Does not re-read live users.plan — Pro/Free is fixed at reserve time.
 */
export async function chargeSuccessfulImageCredit(input: {
  userId: string;
  tool: CreditTool;
  generationId: string;
  imageSlot: CreditImageSlot;
  note?: string | null;
  amount?: number;
}): Promise<void> {
  await settleGenerationSlot({
    userId: input.userId,
    tool: input.tool,
    generationId: input.generationId,
    imageSlot: input.imageSlot,
    amount: input.amount,
    note: input.note ?? null,
  });
}

export async function adjustUserCredits(input: {
  userId: string;
  delta: number;
  reason: CreditAdjustReason;
  note: string;
  actorId: string;
  periodKey?: string;
}): Promise<CreditAdjustResult> {
  const note = input.note.trim();
  const actorId = input.actorId.trim();

  if (!Number.isInteger(input.delta) || input.delta === 0) {
    throw AppError.validation("Adjustment amount must be a non-zero integer.");
  }

  if (input.reason === "refund" && input.delta <= 0) {
    throw AppError.validation("Refunds must add credits.");
  }

  if (!note) {
    throw AppError.validation("A note is required for credit adjustments.");
  }

  if (!actorId) {
    throw AppError.validation("An actor is required for credit adjustments.");
  }

  const supabase = createAdminSupabaseClient();
  const periodKey = input.periodKey ?? getUtcMonthKey(new Date());

  const { data, error } = await supabase.rpc("adjust_user_credits", {
    p_user_id: input.userId,
    p_delta: input.delta,
    p_reason: input.reason,
    p_note: note,
    p_actor_id: actorId,
    p_period_key: periodKey,
  });

  if (error) {
    if (isRpcError(error, "insufficient_credits")) {
      throw AppError.validation("Not enough credits for this adjustment.");
    }

    logServerError(error, "creditService.adjustUserCredits");
    throw new AppError("Unable to adjust credits.", "INTERNAL", 500);
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row.balance !== "number" || !row.ledger_id) {
    throw new AppError("Unable to adjust credits.", "INTERNAL", 500);
  }

  return {
    balance: row.balance,
    ledgerId: String(row.ledger_id),
  };
}

export async function listCreditLedgerForUser(
  userId: string,
  range: { from: Date; to: Date },
): Promise<CreditLedgerEntry[]> {
  const supabase = createAdminSupabaseClient();

  const { data, error } = await supabase
    .from("user_credit_ledger")
    .select(LEDGER_COLUMNS)
    .eq("user_id", userId)
    .gte("created_at", range.from.toISOString())
    .lte("created_at", range.to.toISOString())
    .order("created_at", { ascending: false });

  if (error) {
    logServerError(error, "creditService.listCreditLedgerForUser");
    throw new AppError("Unable to load usage history.", "INTERNAL", 500);
  }

  return (data ?? []).map(toLedgerEntry);
}

export async function getUsageSummaryForUser(
  userId: string,
  period: UsagePeriod,
  now = new Date(),
): Promise<UsageSummary> {
  const range = getUsagePeriodRange(period, now);
  const plan = await getUserPlan(userId);
  const wallet = await ensureCreditWallet(userId, now);
  const entries = await listCreditLedgerForUser(userId, range);

  const spentInPeriod = entries.reduce((sum, entry) => {
    if (entry.reason !== "generation_spend") {
      return sum;
    }
    return sum + Math.abs(entry.delta);
  }, 0);

  return {
    plan,
    wallet,
    entries,
    period,
    from: range.from.toISOString(),
    to: range.to.toISOString(),
    spentInPeriod,
  };
}
