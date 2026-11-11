import type {
  CreditImageSlot,
  CreditTool,
  UserPlan,
} from "@/features/usage/constants";

export type CreditWallet = {
  balance: number;
  updatedAt: string | null;
  periodKey: string | null;
};

export type CreditLedgerReason =
  | "starter_grant"
  | "monthly_reset"
  | "reservation_hold"
  | "reservation_release"
  | "generation_spend"
  | "adjustment"
  | "refund";

export type CreditLedgerEntry = {
  id: string;
  delta: number;
  balanceAfter: number;
  reason: CreditLedgerReason;
  tool: CreditTool | null;
  generationId: string | null;
  imageSlot: string | null;
  note: string | null;
  periodKey: string | null;
  actorId: string | null;
  createdAt: string;
};

export type CreditAdjustReason = Extract<
  CreditLedgerReason,
  "adjustment" | "refund"
>;

export type CreditAdjustResult = {
  balance: number;
  ledgerId: string;
};

export type CreditReservation = {
  id: string;
  generationId: string;
  tool: CreditTool;
  amountReserved: number;
  amountSettled: number;
  billingPlan: UserPlan;
  availableBalance: number;
  alreadyReserved: boolean;
};

export type SettleSlotResult =
  | {
      ok: true;
      alreadySettled: boolean;
      reservationId: string | null;
      availableBalance: number;
      status: string;
    }
  | {
      ok: false;
      pending: true;
      reason: string;
    };

export type ReleaseReservationResult = {
  reservationId: string | null;
  availableBalance: number;
  amountReleased: number;
  alreadyReleased: boolean;
  status: string;
};

export type UsageSummary = {
  plan: UserPlan;
  wallet: CreditWallet;
  entries: CreditLedgerEntry[];
  period: "week" | "month";
  from: string;
  to: string;
  spentInPeriod: number;
};

export type PendingCreditCharge = {
  userId: string;
  tool: CreditTool;
  generationId: string;
  imageSlot: CreditImageSlot;
  amount: number;
  error: string;
};
