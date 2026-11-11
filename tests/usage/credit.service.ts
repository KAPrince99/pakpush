import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const tables = vi.hoisted(() => {
  type Wallet = {
    user_id: string;
    balance: number;
    period_key: string | null;
    created_at: string;
    updated_at: string;
  };

  type Ledger = {
    id: string;
    user_id: string;
    delta: number;
    balance_after: number;
    reason: string;
    tool: string | null;
    generation_id: string | null;
    image_slot: string | null;
    note: string | null;
    period_key: string | null;
    actor_id: string | null;
    created_at: string;
  };

  type Reservation = {
    id: string;
    user_id: string;
    generation_id: string;
    tool: string;
    amount_reserved: number;
    amount_settled: number;
    status: string;
    billing_plan: "free" | "pro";
    period_key: string;
  };

  type Outbox = {
    user_id: string;
    generation_id: string;
    tool: string;
    image_slot: string;
    amount: number;
    error: string | null;
    status: string;
  };

  type User = {
    id: string;
    plan: "free" | "pro";
  };

  type FlatLayGeneration = {
    id: string;
    user_id: string;
    output_url: string | null;
    status: string;
    created_at: string;
  };

  type OnModelGeneration = {
    id: string;
    user_id: string;
    output_url: string | null;
    output_back_url: string | null;
    output_choice: string | null;
    status: string;
    created_at: string;
  };

  type ImageReferenceGeneration = {
    id: string;
    user_id: string;
    output_url: string | null;
    status: string;
    created_at: string;
  };

  const wallets: Wallet[] = [];
  const ledger: Ledger[] = [];
  const reservations: Reservation[] = [];
  const outbox: Outbox[] = [];
  const users: User[] = [];
  const flatLayGenerations: FlatLayGeneration[] = [];
  const onModelGenerations: OnModelGeneration[] = [];
  const imageReferenceGenerations: ImageReferenceGeneration[] = [];
  let idCounter = 0;

  function reset() {
    wallets.length = 0;
    ledger.length = 0;
    reservations.length = 0;
    outbox.length = 0;
    users.length = 0;
    flatLayGenerations.length = 0;
    onModelGenerations.length = 0;
    imageReferenceGenerations.length = 0;
    idCounter = 0;
    users.push({ id: "user-1", plan: "free" });
  }

  function ensureWalletRpc(args: {
    p_user_id: string;
    p_period_key: string;
    p_starter_amount: number;
  }) {
    let wallet = wallets.find((row) => row.user_id === args.p_user_id);
    let created = false;

    if (!wallet) {
      wallet = {
        user_id: args.p_user_id,
        balance: args.p_starter_amount,
        period_key: args.p_period_key,
        created_at: "2026-06-01T12:00:00.000Z",
        updated_at: "2026-06-01T12:00:00.000Z",
      };
      wallets.push(wallet);
      created = true;

      if (
        !ledger.some(
          (entry) =>
            entry.user_id === args.p_user_id && entry.reason === "starter_grant",
        )
      ) {
        ledger.push({
          id: `ledger-${++idCounter}`,
          user_id: args.p_user_id,
          delta: args.p_starter_amount,
          balance_after: args.p_starter_amount,
          reason: "starter_grant",
          tool: null,
          generation_id: null,
          image_slot: null,
          note: "Starter credits",
          period_key: args.p_period_key,
          actor_id: null,
          created_at: "2026-06-01T12:00:00.000Z",
        });
      }
    }

    return {
      data: [
        {
          balance: wallet.balance,
          period_key: wallet.period_key,
          created,
        },
      ],
      error: null,
    };
  }

  function ensurePeriodRpc(args: {
    p_user_id: string;
    p_period_key: string;
    p_monthly_amount: number;
  }) {
    ensureWalletRpc({
      p_user_id: args.p_user_id,
      p_period_key: args.p_period_key,
      p_starter_amount: args.p_monthly_amount,
    });

    const wallet = wallets.find((row) => row.user_id === args.p_user_id)!;
    const user = users.find((row) => row.id === args.p_user_id);
    const plan = user?.plan ?? "free";
    let resetApplied = false;

    if (plan === "free" && wallet.period_key !== args.p_period_key) {
      const delta = args.p_monthly_amount - wallet.balance;
      wallet.balance = args.p_monthly_amount;
      wallet.period_key = args.p_period_key;
      wallet.updated_at = "2026-06-01T13:00:00.000Z";
      resetApplied = true;

      if (
        delta !== 0 &&
        !ledger.some(
          (entry) =>
            entry.user_id === args.p_user_id &&
            entry.reason === "monthly_reset" &&
            entry.period_key === args.p_period_key,
        )
      ) {
        ledger.push({
          id: `ledger-${++idCounter}`,
          user_id: args.p_user_id,
          delta,
          balance_after: wallet.balance,
          reason: "monthly_reset",
          tool: null,
          generation_id: null,
          image_slot: null,
          note: `Monthly Free reset (${args.p_period_key})`,
          period_key: args.p_period_key,
          actor_id: null,
          created_at: "2026-06-01T13:00:00.000Z",
        });
      }
    }

    return {
      data: [
        {
          balance: wallet.balance,
          period_key: wallet.period_key,
          reset_applied: resetApplied,
        },
      ],
      error: null,
    };
  }

  function createAdminSupabaseClient() {
    return {
      from(table: string) {
        if (table === "users") {
          const filters: { column: string; value: unknown }[] = [];
          const builder = {
            select() {
              return builder;
            },
            eq(column: string, value: unknown) {
              filters.push({ column, value });
              return builder;
            },
            maybeSingle() {
              const row = users.find((entry) =>
                filters.every(
                  (filter) => entry[filter.column as keyof User] === filter.value,
                ),
              );
              return Promise.resolve({
                data: row ? { plan: row.plan } : null,
                error: null,
              });
            },
          };
          return builder;
        }

        if (table === "user_credit_wallets") {
          const filters: { column: string; value: unknown }[] = [];
          const builder = {
            select() {
              return builder;
            },
            eq(column: string, value: unknown) {
              filters.push({ column, value });
              return builder;
            },
            maybeSingle() {
              const row = wallets.find((entry) =>
                filters.every(
                  (filter) =>
                    entry[filter.column as keyof Wallet] === filter.value,
                ),
              );
              return Promise.resolve({ data: row ?? null, error: null });
            },
          };
          return builder;
        }

        if (table === "user_credit_ledger") {
          const filters: {
            column: string;
            value?: unknown;
            values?: unknown[];
            op: "eq" | "gte" | "lte" | "in";
          }[] = [];
          let ascending = false;

          const builder = {
            select() {
              return builder;
            },
            eq(column: string, value: unknown) {
              filters.push({ column, value, op: "eq" });
              return builder;
            },
            in(column: string, values: unknown[]) {
              filters.push({ column, values, op: "in" });
              return builder;
            },
            gte(column: string, value: unknown) {
              filters.push({ column, value, op: "gte" });
              return builder;
            },
            lte(column: string, value: unknown) {
              filters.push({ column, value, op: "lte" });
              return builder;
            },
            order(_column: string, options?: { ascending?: boolean }) {
              ascending = Boolean(options?.ascending);
              return builder;
            },
            then(
              resolve: (value: {
                data: Ledger[];
                error: null;
              }) => unknown,
            ) {
              let rows = ledger.filter((entry) =>
                filters.every((filter) => {
                  const current = entry[filter.column as keyof Ledger];
                  if (filter.op === "eq") {
                    return current === filter.value;
                  }
                  if (filter.op === "in") {
                    return (filter.values ?? []).includes(current);
                  }
                  if (filter.op === "gte") {
                    return String(current) >= String(filter.value);
                  }
                  return String(current) <= String(filter.value);
                }),
              );
              rows = [...rows].sort((a, b) =>
                ascending
                  ? a.created_at.localeCompare(b.created_at)
                  : b.created_at.localeCompare(a.created_at),
              );
              return Promise.resolve(resolve({ data: rows, error: null }));
            },
          };
          return builder;
        }

        if (table === "user_credit_charge_outbox") {
          const filters: { column: string; value: unknown }[] = [];
          let updatePayload: Record<string, unknown> | null = null;
          let selectMode = false;
          let ascending = true;
          let limitCount: number | null = null;

          const builder = {
            select() {
              selectMode = true;
              return builder;
            },
            upsert(payload: Record<string, unknown>) {
              const generationId = String(payload.generation_id);
              const tool = String(payload.tool);
              const imageSlot = String(payload.image_slot);
              const existing = outbox.find(
                (row) =>
                  row.generation_id === generationId &&
                  row.tool === tool &&
                  row.image_slot === imageSlot,
              );
              if (existing) {
                existing.amount = Number(payload.amount);
                existing.error = (payload.error as string | null) ?? null;
                existing.status = String(payload.status ?? "pending");
              } else {
                outbox.push({
                  user_id: String(payload.user_id),
                  generation_id: generationId,
                  tool,
                  image_slot: imageSlot,
                  amount: Number(payload.amount),
                  error: (payload.error as string | null) ?? null,
                  status: String(payload.status ?? "pending"),
                });
              }
              return Promise.resolve({ data: null, error: null });
            },
            update(payload: Record<string, unknown>) {
              updatePayload = payload;
              return builder;
            },
            eq(column: string, value: unknown) {
              filters.push({ column, value });
              return builder;
            },
            order(_column: string, options?: { ascending?: boolean }) {
              ascending = options?.ascending !== false;
              return builder;
            },
            limit(count: number) {
              limitCount = count;
              return builder;
            },
            then(
              resolve: (value: {
                data: Outbox[] | null;
                error: null;
              }) => unknown,
            ) {
              if (updatePayload) {
                for (const row of outbox) {
                  const matches = filters.every((filter) => {
                    if (filter.column === "generation_id") {
                      return row.generation_id === filter.value;
                    }
                    if (filter.column === "tool") {
                      return row.tool === filter.value;
                    }
                    if (filter.column === "image_slot") {
                      return row.image_slot === filter.value;
                    }
                    if (filter.column === "status") {
                      return row.status === filter.value;
                    }
                    return true;
                  });
                  if (matches) {
                    if (typeof updatePayload.status === "string") {
                      row.status = updatePayload.status;
                    }
                    if ("error" in updatePayload) {
                      row.error = (updatePayload.error as string | null) ?? null;
                    }
                  }
                }
                return Promise.resolve(resolve({ data: null, error: null }));
              }

              if (selectMode) {
                let rows = outbox.filter((row) =>
                  filters.every((filter) => {
                    if (filter.column === "user_id") {
                      return row.user_id === filter.value;
                    }
                    if (filter.column === "status") {
                      return row.status === filter.value;
                    }
                    if (filter.column === "generation_id") {
                      return row.generation_id === filter.value;
                    }
                    if (filter.column === "tool") {
                      return row.tool === filter.value;
                    }
                    if (filter.column === "image_slot") {
                      return row.image_slot === filter.value;
                    }
                    return true;
                  }),
                );
                rows = [...rows].sort((a, b) =>
                  ascending
                    ? a.generation_id.localeCompare(b.generation_id)
                    : b.generation_id.localeCompare(a.generation_id),
                );
                if (limitCount != null) {
                  rows = rows.slice(0, limitCount);
                }
                return Promise.resolve(resolve({ data: rows, error: null }));
              }

              return Promise.resolve(resolve({ data: null, error: null }));
            },
          };
          return builder;
        }

        if (table === "flat_lay_generations") {
          const filters: {
            column: string;
            value?: unknown;
            op: "eq" | "not_null";
          }[] = [];
          let limitCount: number | null = null;

          const builder = {
            select() {
              return builder;
            },
            eq(column: string, value: unknown) {
              filters.push({ column, value, op: "eq" });
              return builder;
            },
            not(column: string, op: string, value: unknown) {
              if (op === "is" && value === null) {
                filters.push({ column, op: "not_null" });
              }
              return builder;
            },
            order() {
              return builder;
            },
            limit(count: number) {
              limitCount = count;
              return builder;
            },
            then(
              resolve: (value: {
                data: FlatLayGeneration[];
                error: null;
              }) => unknown,
            ) {
              let rows = flatLayGenerations.filter((entry) =>
                filters.every((filter) => {
                  const current =
                    entry[filter.column as keyof FlatLayGeneration];
                  if (filter.op === "not_null") {
                    return current != null;
                  }
                  return current === filter.value;
                }),
              );
              if (limitCount != null) {
                rows = rows.slice(0, limitCount);
              }
              return Promise.resolve(resolve({ data: rows, error: null }));
            },
          };
          return builder;
        }

        if (table === "on_model_generations") {
          const filters: { column: string; value: unknown }[] = [];
          let limitCount: number | null = null;

          const builder = {
            select() {
              return builder;
            },
            eq(column: string, value: unknown) {
              filters.push({ column, value });
              return builder;
            },
            order() {
              return builder;
            },
            limit(count: number) {
              limitCount = count;
              return builder;
            },
            then(
              resolve: (value: {
                data: OnModelGeneration[];
                error: null;
              }) => unknown,
            ) {
              let rows = onModelGenerations.filter((entry) =>
                filters.every(
                  (filter) =>
                    entry[filter.column as keyof OnModelGeneration] ===
                    filter.value,
                ),
              );
              if (limitCount != null) {
                rows = rows.slice(0, limitCount);
              }
              return Promise.resolve(resolve({ data: rows, error: null }));
            },
          };
          return builder;
        }

        if (table === "image_reference_generations") {
          const filters: {
            column: string;
            value?: unknown;
            op: "eq" | "not_null";
          }[] = [];
          let limitCount: number | null = null;

          const builder = {
            select() {
              return builder;
            },
            eq(column: string, value: unknown) {
              filters.push({ column, value, op: "eq" });
              return builder;
            },
            not(column: string, op: string, value: unknown) {
              if (op === "is" && value === null) {
                filters.push({ column, op: "not_null" });
              }
              return builder;
            },
            order() {
              return builder;
            },
            limit(count: number) {
              limitCount = count;
              return builder;
            },
            then(
              resolve: (value: {
                data: ImageReferenceGeneration[];
                error: null;
              }) => unknown,
            ) {
              let rows = imageReferenceGenerations.filter((entry) =>
                filters.every((filter) => {
                  const current =
                    entry[filter.column as keyof ImageReferenceGeneration];
                  if (filter.op === "not_null") {
                    return current != null;
                  }
                  return current === filter.value;
                }),
              );
              if (limitCount != null) {
                rows = rows.slice(0, limitCount);
              }
              return Promise.resolve(resolve({ data: rows, error: null }));
            },
          };
          return builder;
        }

        throw new Error(`Unexpected table ${table}`);
      },
      rpc(name: string, args: Record<string, unknown>) {
        if (name === "ensure_credit_wallet") {
          return Promise.resolve(
            ensureWalletRpc(
              args as {
                p_user_id: string;
                p_period_key: string;
                p_starter_amount: number;
              },
            ),
          );
        }

        if (name === "ensure_credit_period") {
          return Promise.resolve(
            ensurePeriodRpc(
              args as {
                p_user_id: string;
                p_period_key: string;
                p_monthly_amount: number;
              },
            ),
          );
        }

        if (name === "reserve_user_credits") {
          const userId = String(args.p_user_id);
          const generationId = String(args.p_generation_id);
          const tool = String(args.p_tool);
          const periodKey = String(args.p_period_key);
          const billingPlan =
            args.p_billing_plan === "pro" ? ("pro" as const) : ("free" as const);
          const amount =
            billingPlan === "pro" ? 0 : Number(args.p_amount ?? 0);

          ensurePeriodRpc({
            p_user_id: userId,
            p_period_key: periodKey,
            p_monthly_amount: 20,
          });

          const existing = reservations.find(
            (row) =>
              row.generation_id === generationId &&
              row.tool === tool &&
              row.status === "open",
          );
          const wallet = wallets.find((row) => row.user_id === userId)!;

          if (existing) {
            return Promise.resolve({
              data: [
                {
                  reservation_id: existing.id,
                  available_balance: wallet.balance,
                  amount_reserved: existing.amount_reserved,
                  already_reserved: true,
                  billing_plan: existing.billing_plan,
                },
              ],
              error: null,
            });
          }

          if (billingPlan === "free" && wallet.balance < amount) {
            return Promise.resolve({
              data: null,
              error: { message: "insufficient_credits" },
            });
          }

          if (billingPlan === "free" && amount > 0) {
            wallet.balance -= amount;
            ledger.push({
              id: `ledger-${++idCounter}`,
              user_id: userId,
              delta: -amount,
              balance_after: wallet.balance,
              reason: "reservation_hold",
              tool,
              generation_id: generationId,
              image_slot: null,
              note: "Credit reservation",
              period_key: periodKey,
              actor_id: null,
              created_at: "2026-06-01T13:00:00.000Z",
            });
          }

          const reservation: Reservation = {
            id: `res-${++idCounter}`,
            user_id: userId,
            generation_id: generationId,
            tool,
            amount_reserved: amount,
            amount_settled: 0,
            status: "open",
            billing_plan: billingPlan,
            period_key: periodKey,
          };
          reservations.push(reservation);

          return Promise.resolve({
            data: [
              {
                reservation_id: reservation.id,
                available_balance: wallet.balance,
                amount_reserved: amount,
                already_reserved: false,
                billing_plan: billingPlan,
              },
            ],
            error: null,
          });
        }

        if (name === "settle_reservation_slot") {
          const userId = String(args.p_user_id);
          const generationId = String(args.p_generation_id);
          const tool = String(args.p_tool);
          const imageSlot = String(args.p_image_slot);
          const slotAmount = Number(args.p_slot_amount);

          const existingSpend = ledger.find(
            (entry) =>
              entry.generation_id === generationId &&
              entry.tool === tool &&
              entry.image_slot === imageSlot &&
              entry.reason === "generation_spend",
          );
          const wallet = wallets.find((row) => row.user_id === userId)!;
          const reservation = reservations.find(
            (row) =>
              row.user_id === userId &&
              row.generation_id === generationId &&
              row.tool === tool,
          );

          if (existingSpend) {
            return Promise.resolve({
              data: [
                {
                  reservation_id: reservation?.id ?? null,
                  available_balance: wallet.balance,
                  amount_settled: reservation?.amount_settled ?? 0,
                  amount_reserved: reservation?.amount_reserved ?? 0,
                  ledger_id: existingSpend.id,
                  already_settled: true,
                  status: reservation?.status ?? "settled",
                },
              ],
              error: null,
            });
          }

          if (!reservation || reservation.status !== "open") {
            if (reservation?.billing_plan === "pro") {
              return Promise.resolve({
                data: [
                  {
                    reservation_id: reservation.id,
                    available_balance: wallet.balance,
                    amount_settled: reservation.amount_settled,
                    amount_reserved: reservation.amount_reserved,
                    ledger_id: null,
                    already_settled: false,
                    status: "settled",
                  },
                ],
                error: null,
              });
            }
            return Promise.resolve({
              data: null,
              error: { message: "reservation_missing" },
            });
          }

          if (reservation.billing_plan === "pro") {
            reservation.status = "settled";
            return Promise.resolve({
              data: [
                {
                  reservation_id: reservation.id,
                  available_balance: wallet.balance,
                  amount_settled: reservation.amount_settled,
                  amount_reserved: reservation.amount_reserved,
                  ledger_id: null,
                  already_settled: false,
                  status: "settled",
                },
              ],
              error: null,
            });
          }

          if (reservation.amount_settled + slotAmount > reservation.amount_reserved) {
            return Promise.resolve({
              data: null,
              error: { message: "reservation_over_settle" },
            });
          }

          reservation.amount_settled += slotAmount;
          if (reservation.amount_settled >= reservation.amount_reserved) {
            reservation.status = "settled";
          }

          const spendId = `ledger-${++idCounter}`;
          ledger.push({
            id: spendId,
            user_id: userId,
            delta: -slotAmount,
            balance_after: wallet.balance,
            reason: "generation_spend",
            tool,
            generation_id: generationId,
            image_slot: imageSlot,
            note: "Settled generation slot",
            period_key: reservation.period_key,
            actor_id: null,
            created_at: "2026-06-01T13:00:00.000Z",
          });

          return Promise.resolve({
            data: [
              {
                reservation_id: reservation.id,
                available_balance: wallet.balance,
                amount_settled: reservation.amount_settled,
                amount_reserved: reservation.amount_reserved,
                ledger_id: spendId,
                already_settled: false,
                status: reservation.status,
              },
            ],
            error: null,
          });
        }

        if (name === "release_reservation") {
          const userId = String(args.p_user_id);
          const generationId = String(args.p_generation_id);
          const tool = String(args.p_tool);
          const wallet = wallets.find((row) => row.user_id === userId)!;
          const reservation = reservations.find(
            (row) =>
              row.user_id === userId &&
              row.generation_id === generationId &&
              row.tool === tool,
          );

          if (!reservation || reservation.status !== "open") {
            return Promise.resolve({
              data: [
                {
                  reservation_id: reservation?.id ?? null,
                  available_balance: wallet.balance,
                  amount_released: 0,
                  already_released: true,
                  status: reservation?.status ?? "released",
                },
              ],
              error: null,
            });
          }

          const remainder =
            reservation.amount_reserved - reservation.amount_settled;
          if (reservation.billing_plan === "free" && remainder > 0) {
            wallet.balance += remainder;
            ledger.push({
              id: `ledger-${++idCounter}`,
              user_id: userId,
              delta: remainder,
              balance_after: wallet.balance,
              reason: "reservation_release",
              tool,
              generation_id: generationId,
              image_slot: null,
              note: "Released unused reservation",
              period_key: reservation.period_key,
              actor_id: null,
              created_at: "2026-06-01T13:00:00.000Z",
            });
          }
          reservation.status = "released";

          return Promise.resolve({
            data: [
              {
                reservation_id: reservation.id,
                available_balance: wallet.balance,
                amount_released: remainder,
                already_released: false,
                status: "released",
              },
            ],
            error: null,
          });
        }

        if (name === "debit_user_credits") {
          const existing = ledger.find(
            (entry) =>
              entry.generation_id === args.p_generation_id &&
              entry.tool === args.p_tool &&
              entry.image_slot === args.p_image_slot,
          );
          const wallet = wallets.find(
            (row) => row.user_id === args.p_user_id,
          );

          if (existing) {
            return Promise.resolve({
              data: [
                {
                  balance: wallet?.balance ?? 0,
                  ledger_id: existing.id,
                  already_charged: true,
                },
              ],
              error: null,
            });
          }

          if (!wallet) {
            return Promise.resolve({
              data: null,
              error: { message: "wallet_missing" },
            });
          }

          const amount = Number(args.p_amount);
          if (wallet.balance < amount) {
            return Promise.resolve({
              data: null,
              error: { message: "insufficient_credits" },
            });
          }

          wallet.balance -= amount;
          const id = `ledger-${++idCounter}`;
          ledger.push({
            id,
            user_id: String(args.p_user_id),
            delta: -amount,
            balance_after: wallet.balance,
            reason: "generation_spend",
            tool: String(args.p_tool),
            generation_id: String(args.p_generation_id),
            image_slot: String(args.p_image_slot),
            note: (args.p_note as string | null) ?? null,
            period_key: wallet.period_key,
            actor_id: null,
            created_at: "2026-06-01T13:00:00.000Z",
          });

          return Promise.resolve({
            data: [
              { balance: wallet.balance, ledger_id: id, already_charged: false },
            ],
            error: null,
          });
        }

        if (name === "adjust_user_credits") {
          const userId = String(args.p_user_id);
          const delta = Number(args.p_delta);
          const reason = String(args.p_reason);
          const note = String(args.p_note ?? "").trim();
          const actorId = String(args.p_actor_id ?? "").trim();
          const periodKey = String(args.p_period_key);

          if (!Number.isInteger(delta) || delta === 0) {
            return Promise.resolve({
              data: null,
              error: { message: "invalid_adjust_delta" },
            });
          }

          if (reason !== "adjustment" && reason !== "refund") {
            return Promise.resolve({
              data: null,
              error: { message: "invalid_adjust_reason" },
            });
          }

          if (reason === "refund" && delta <= 0) {
            return Promise.resolve({
              data: null,
              error: { message: "invalid_refund_delta" },
            });
          }

          if (!note) {
            return Promise.resolve({
              data: null,
              error: { message: "invalid_adjust_note" },
            });
          }

          if (!actorId) {
            return Promise.resolve({
              data: null,
              error: { message: "invalid_adjust_actor" },
            });
          }

          ensurePeriodRpc({
            p_user_id: userId,
            p_period_key: periodKey,
            p_monthly_amount: 20,
          });

          const wallet = wallets.find((row) => row.user_id === userId);
          if (!wallet) {
            return Promise.resolve({
              data: null,
              error: { message: "wallet_missing" },
            });
          }

          const nextBalance = wallet.balance + delta;
          if (nextBalance < 0) {
            return Promise.resolve({
              data: null,
              error: { message: "insufficient_credits" },
            });
          }

          wallet.balance = nextBalance;
          wallet.updated_at = "2026-06-01T14:00:00.000Z";
          const ledgerId = `ledger-${++idCounter}`;
          ledger.push({
            id: ledgerId,
            user_id: userId,
            delta,
            balance_after: nextBalance,
            reason,
            tool: null,
            generation_id: null,
            image_slot: null,
            note,
            period_key: periodKey,
            actor_id: actorId,
            created_at: "2026-06-01T14:00:00.000Z",
          });

          return Promise.resolve({
            data: [{ balance: nextBalance, ledger_id: ledgerId }],
            error: null,
          });
        }

        return Promise.resolve({
          data: null,
          error: { message: `unexpected rpc ${name}` },
        });
      },
    };
  }

  return {
    wallets,
    ledger,
    reservations,
    outbox,
    users,
    flatLayGenerations,
    onModelGenerations,
    imageReferenceGenerations,
    reset,
    createAdminSupabaseClient,
  };
});

vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabaseClient: tables.createAdminSupabaseClient,
}));

const generationMode = vi.hoisted(() => ({
  current: "live" as "live" | "dummy",
}));

vi.mock("@/lib/generations/mode", () => ({
  getGenerationMode: () => generationMode.current,
}));

import {
  adjustUserCredits,
  assertHasCredits,
  chargeSuccessfulImageCredit,
  ensureCreditWallet,
  getUsageSummaryForUser,
  releaseGenerationReservation,
  reserveCreditsForGeneration,
  settleGenerationSlot,
} from "@/services/usage/credit.service";
import { reconcileUnchargedOutputs } from "@/services/usage/reconcile-credits.service";
import { STARTER_CREDIT_BALANCE } from "@/features/usage/constants";

describe("credit service", () => {
  beforeEach(() => {
    tables.reset();
    generationMode.current = "live";
  });

  it("grants starter credits when creating a wallet", async () => {
    expect(STARTER_CREDIT_BALANCE).toBe(20);
    const wallet = await ensureCreditWallet(
      "user-1",
      new Date("2026-06-10T12:00:00.000Z"),
    );
    expect(wallet.balance).toBe(20);
    expect(wallet.periodKey).toBe("2026-06");
    expect(tables.ledger).toHaveLength(1);
    expect(tables.ledger[0]?.reason).toBe("starter_grant");
    expect(tables.ledger[0]?.delta).toBe(20);
  });

  it("does not grant starter credits twice in the same month", async () => {
    const now = new Date("2026-06-10T12:00:00.000Z");
    await ensureCreditWallet("user-1", now);
    await ensureCreditWallet("user-1", now);

    expect(tables.wallets).toHaveLength(1);
    expect(tables.wallets[0]?.balance).toBe(STARTER_CREDIT_BALANCE);
    expect(
      tables.ledger.filter((entry) => entry.reason === "starter_grant"),
    ).toHaveLength(1);
  });

  it("resets free balance to 20 on a new UTC month", async () => {
    await ensureCreditWallet("user-1", new Date("2026-06-10T12:00:00.000Z"));
    tables.wallets[0]!.balance = 5;

    const wallet = await ensureCreditWallet(
      "user-1",
      new Date("2026-07-01T00:00:00.000Z"),
    );

    expect(wallet.balance).toBe(20);
    expect(wallet.periodKey).toBe("2026-07");
    expect(
      tables.ledger.filter((entry) => entry.reason === "monthly_reset"),
    ).toHaveLength(1);
    expect(
      tables.ledger.find((entry) => entry.reason === "monthly_reset")?.delta,
    ).toBe(15);
  });

  it("resets down to 20 when leftover is above the monthly allotment", async () => {
    await ensureCreditWallet("user-1", new Date("2026-06-10T12:00:00.000Z"));
    tables.wallets[0]!.balance = 25;

    const wallet = await ensureCreditWallet(
      "user-1",
      new Date("2026-07-02T00:00:00.000Z"),
    );

    expect(wallet.balance).toBe(20);
    expect(
      tables.ledger.find((entry) => entry.reason === "monthly_reset")?.delta,
    ).toBe(-5);
  });

  it("blocks when free balance is too low", async () => {
    const now = new Date();
    await ensureCreditWallet("user-1", now);
    tables.wallets[0]!.balance = 1;

    await expect(assertHasCredits("user-1", 2)).rejects.toThrow(
      /Not enough credits/,
    );
  });

  it("skips credit checks and charges for pro users", async () => {
    tables.users[0]!.plan = "pro";
    await ensureCreditWallet("user-1", new Date("2026-06-10T12:00:00.000Z"));
    tables.wallets[0]!.balance = 0;

    await expect(assertHasCredits("user-1", 100)).resolves.toMatchObject({
      balance: 0,
    });

    await reserveCreditsForGeneration({
      userId: "user-1",
      tool: "flat_lay",
      generationId: "gen-pro",
      amount: 2,
      billingPlan: "pro",
      now: new Date("2026-06-10T12:00:00.000Z"),
    });
    await chargeSuccessfulImageCredit({
      userId: "user-1",
      tool: "flat_lay",
      generationId: "gen-pro",
      imageSlot: "output",
    });

    expect(tables.wallets[0]?.balance).toBe(0);
    expect(
      tables.ledger.filter((entry) => entry.reason === "generation_spend"),
    ).toHaveLength(0);
  });

  it("skips credit checks and charges in dummy generation mode", async () => {
    generationMode.current = "dummy";
    const wallet = await ensureCreditWallet(
      "user-1",
      new Date("2026-06-10T12:00:00.000Z"),
    );
    tables.wallets[0]!.balance = 0;

    await expect(assertHasCredits("user-1", 100)).resolves.toMatchObject({
      balance: expect.any(Number),
    });

    await chargeSuccessfulImageCredit({
      userId: "user-1",
      tool: "flat_lay",
      generationId: "gen-dummy",
      imageSlot: "output",
    });

    expect(
      tables.ledger.filter((entry) => entry.reason === "generation_spend"),
    ).toHaveLength(0);
    expect(wallet.balance).toBe(STARTER_CREDIT_BALANCE);
  });

  it("settles once per generation slot for free users", async () => {
    await ensureCreditWallet("user-1", new Date("2026-06-10T12:00:00.000Z"));
    await reserveCreditsForGeneration({
      userId: "user-1",
      tool: "flat_lay",
      generationId: "gen-1",
      amount: 2,
      billingPlan: "free",
      now: new Date("2026-06-10T12:00:00.000Z"),
    });

    await chargeSuccessfulImageCredit({
      userId: "user-1",
      tool: "flat_lay",
      generationId: "gen-1",
      imageSlot: "output",
    });
    await chargeSuccessfulImageCredit({
      userId: "user-1",
      tool: "flat_lay",
      generationId: "gen-1",
      imageSlot: "output",
    });

    expect(tables.wallets[0]?.balance).toBe(STARTER_CREDIT_BALANCE - 2);
    expect(
      tables.ledger.filter((entry) => entry.reason === "generation_spend"),
    ).toHaveLength(1);
  });

  it("honors pro billing_plan snapshot after live plan downgrade", async () => {
    tables.users[0]!.plan = "pro";
    await ensureCreditWallet("user-1", new Date("2026-06-10T12:00:00.000Z"));

    await reserveCreditsForGeneration({
      userId: "user-1",
      tool: "flat_lay",
      generationId: "gen-pro-snap",
      amount: 2,
      billingPlan: "pro",
      now: new Date("2026-06-10T12:00:00.000Z"),
    });

    tables.users[0]!.plan = "free";
    tables.wallets[0]!.balance = 20;

    const settled = await settleGenerationSlot({
      userId: "user-1",
      tool: "flat_lay",
      generationId: "gen-pro-snap",
      imageSlot: "output",
      amount: 2,
    });

    expect(settled.ok).toBe(true);
    expect(tables.wallets[0]?.balance).toBe(20);
    expect(
      tables.ledger.filter((entry) => entry.reason === "generation_spend"),
    ).toHaveLength(0);
  });

  it("reserves, settles, and releases unused credits", async () => {
    await ensureCreditWallet("user-1", new Date("2026-06-10T12:00:00.000Z"));

    const reserved = await reserveCreditsForGeneration({
      userId: "user-1",
      tool: "on_model",
      generationId: "gen-om-1",
      amount: 6,
      billingPlan: "free",
      now: new Date("2026-06-10T12:00:00.000Z"),
    });

    expect(reserved.amountReserved).toBe(6);
    expect(tables.wallets[0]?.balance).toBe(14);

    const settled = await settleGenerationSlot({
      userId: "user-1",
      tool: "on_model",
      generationId: "gen-om-1",
      imageSlot: "front",
      amount: 3,
    });
    expect(settled.ok).toBe(true);
    expect(tables.wallets[0]?.balance).toBe(14);

    const released = await releaseGenerationReservation({
      userId: "user-1",
      tool: "on_model",
      generationId: "gen-om-1",
    });
    expect(released.amountReleased).toBe(3);
    expect(tables.wallets[0]?.balance).toBe(17);
    expect(
      tables.ledger.filter((entry) => entry.reason === "generation_spend"),
    ).toHaveLength(1);
  });

  it("includes plan in usage summary", async () => {
    const summary = await getUsageSummaryForUser(
      "user-1",
      "week",
      new Date("2026-06-10T15:00:00.000Z"),
    );

    expect(summary.plan).toBe("free");
    expect(summary.wallet.balance).toBe(20);
  });

  it("reconciles pending outbox slots against an open reservation", async () => {
    await ensureCreditWallet("user-1", new Date("2026-06-10T12:00:00.000Z"));
    await reserveCreditsForGeneration({
      userId: "user-1",
      tool: "flat_lay",
      generationId: "gen-reconcile-1",
      amount: 2,
      billingPlan: "free",
      now: new Date("2026-06-10T12:00:00.000Z"),
    });

    tables.outbox.push({
      user_id: "user-1",
      generation_id: "gen-reconcile-1",
      tool: "flat_lay",
      image_slot: "output",
      amount: 2,
      error: "settle_failed",
      status: "pending",
    });

    const result = await reconcileUnchargedOutputs("user-1");

    expect(result).toEqual({
      attempted: 1,
      charged: 1,
      pending: 0,
      cancelled: 0,
    });
    expect(
      tables.ledger.filter((entry) => entry.reason === "generation_spend"),
    ).toHaveLength(1);
    expect(tables.outbox[0]?.status).toBe("charged");
  });

  it("cancels orphan outbox rows when no reservation exists", async () => {
    await ensureCreditWallet("user-1", new Date("2026-06-10T12:00:00.000Z"));

    tables.outbox.push({
      user_id: "user-1",
      generation_id: "gen-reconcile-2",
      tool: "flat_lay",
      image_slot: "output",
      amount: 2,
      error: "reservation_missing",
      status: "pending",
    });

    const result = await reconcileUnchargedOutputs("user-1");

    expect(result).toEqual({
      attempted: 1,
      charged: 0,
      pending: 0,
      cancelled: 1,
    });
    expect(tables.wallets[0]?.balance).toBe(STARTER_CREDIT_BALANCE);
    expect(
      tables.ledger.filter((entry) => entry.reason === "generation_spend"),
    ).toHaveLength(0);
    expect(tables.outbox[0]?.status).toBe("cancelled");
  });

  it("does not back-charge completed generations without an outbox row", async () => {
    await ensureCreditWallet("user-1", new Date("2026-06-10T12:00:00.000Z"));

    tables.flatLayGenerations.push({
      id: "gen-historical",
      user_id: "user-1",
      output_url: "https://example.com/out.png",
      status: "completed",
      created_at: "2026-06-10T12:00:00.000Z",
    });

    const result = await reconcileUnchargedOutputs("user-1");

    expect(result).toEqual({
      attempted: 0,
      charged: 0,
      pending: 0,
      cancelled: 0,
    });
    expect(tables.wallets[0]?.balance).toBe(STARTER_CREDIT_BALANCE);
    expect(
      tables.ledger.filter((entry) => entry.reason === "generation_spend"),
    ).toHaveLength(0);
  });

  it("skips reconcile in dummy generation mode", async () => {
    generationMode.current = "dummy";
    tables.outbox.push({
      user_id: "user-1",
      generation_id: "gen-dummy-reconcile",
      tool: "flat_lay",
      image_slot: "output",
      amount: 2,
      error: null,
      status: "pending",
    });

    const result = await reconcileUnchargedOutputs("user-1");
    expect(result).toEqual({
      attempted: 0,
      charged: 0,
      pending: 0,
      cancelled: 0,
    });
  });

  it("rejects a second reserve when available credits are insufficient", async () => {
    await ensureCreditWallet("user-1", new Date("2026-06-10T12:00:00.000Z"));
    tables.wallets[0]!.balance = 4;

    await reserveCreditsForGeneration({
      userId: "user-1",
      tool: "flat_lay",
      generationId: "gen-a",
      amount: 2,
      billingPlan: "free",
      now: new Date("2026-06-10T12:00:00.000Z"),
    });
    expect(tables.wallets[0]?.balance).toBe(2);

    await expect(
      reserveCreditsForGeneration({
        userId: "user-1",
        tool: "flat_lay",
        generationId: "gen-b",
        amount: 3,
        billingPlan: "free",
        now: new Date("2026-06-10T12:00:00.000Z"),
      }),
    ).rejects.toThrow(/Not enough credits/);
    expect(tables.wallets[0]?.balance).toBe(2);
    expect(tables.reservations).toHaveLength(1);
  });

  it("restores available credits when releasing after a failed job", async () => {
    await ensureCreditWallet("user-1", new Date("2026-06-10T12:00:00.000Z"));

    await reserveCreditsForGeneration({
      userId: "user-1",
      tool: "flat_lay",
      generationId: "gen-fail-1",
      amount: 2,
      billingPlan: "free",
      now: new Date("2026-06-10T12:00:00.000Z"),
    });
    expect(tables.wallets[0]?.balance).toBe(18);

    const released = await releaseGenerationReservation({
      userId: "user-1",
      tool: "flat_lay",
      generationId: "gen-fail-1",
      note: "Job failed",
    });

    expect(released.amountReleased).toBe(2);
    expect(tables.wallets[0]?.balance).toBe(20);
    expect(
      tables.ledger.filter((entry) => entry.reason === "generation_spend"),
    ).toHaveLength(0);
  });

  it("settles front and releases back remainder on partial on-model success", async () => {
    await ensureCreditWallet("user-1", new Date("2026-06-10T12:00:00.000Z"));

    await reserveCreditsForGeneration({
      userId: "user-1",
      tool: "on_model",
      generationId: "gen-om-partial",
      amount: 6,
      billingPlan: "free",
      now: new Date("2026-06-10T12:00:00.000Z"),
    });

    const front = await settleGenerationSlot({
      userId: "user-1",
      tool: "on_model",
      generationId: "gen-om-partial",
      imageSlot: "front",
      amount: 3,
    });
    expect(front.ok).toBe(true);

    const released = await releaseGenerationReservation({
      userId: "user-1",
      tool: "on_model",
      generationId: "gen-om-partial",
      note: "Back failed",
    });

    expect(released.amountReleased).toBe(3);
    expect(tables.wallets[0]?.balance).toBe(17);
    expect(
      tables.ledger.filter((entry) => entry.reason === "generation_spend"),
    ).toHaveLength(1);
    expect(
      tables.ledger.filter((entry) => entry.reason === "reservation_release"),
    ).toHaveLength(1);
  });

  it("grants starter credits only once under concurrent ensure calls", async () => {
    const now = new Date("2026-06-10T12:00:00.000Z");
    const [first, second] = await Promise.all([
      ensureCreditWallet("user-1", now),
      ensureCreditWallet("user-1", now),
    ]);

    expect(first.balance).toBe(20);
    expect(second.balance).toBe(20);
    expect(tables.wallets).toHaveLength(1);
    expect(
      tables.ledger.filter((entry) => entry.reason === "starter_grant"),
    ).toHaveLength(1);
  });

  it("writes only one monthly_reset ledger row per period", async () => {
    await ensureCreditWallet("user-1", new Date("2026-06-10T12:00:00.000Z"));
    tables.wallets[0]!.balance = 7;

    const july = new Date("2026-07-01T00:00:00.000Z");
    await ensureCreditWallet("user-1", july);
    await ensureCreditWallet("user-1", july);

    expect(
      tables.ledger.filter(
        (entry) =>
          entry.reason === "monthly_reset" && entry.period_key === "2026-07",
      ),
    ).toHaveLength(1);
    expect(tables.wallets[0]?.balance).toBe(20);
  });

  it("refreshes available credits to 20 on reserve after a month change", async () => {
    await ensureCreditWallet("user-1", new Date("2026-06-10T12:00:00.000Z"));
    tables.wallets[0]!.balance = 5;

    await reserveCreditsForGeneration({
      userId: "user-1",
      tool: "flat_lay",
      generationId: "gen-july",
      amount: 2,
      billingPlan: "free",
      now: new Date("2026-07-02T12:00:00.000Z"),
    });

    expect(tables.wallets[0]?.period_key).toBe("2026-07");
    expect(tables.wallets[0]?.balance).toBe(18);
    expect(
      tables.ledger.some(
        (entry) =>
          entry.reason === "monthly_reset" && entry.period_key === "2026-07",
      ),
    ).toBe(true);
  });

  it("refunds credits with an audited ledger row", async () => {
    await ensureCreditWallet("user-1", new Date("2026-06-10T12:00:00.000Z"));
    tables.wallets[0]!.balance = 10;

    const result = await adjustUserCredits({
      userId: "user-1",
      delta: 3,
      reason: "refund",
      note: "Partial back failure goodwill",
      actorId: "ops:jane",
      periodKey: "2026-06",
    });

    expect(result.balance).toBe(13);
    expect(tables.wallets[0]?.balance).toBe(13);
    expect(
      tables.ledger.some(
        (entry) =>
          entry.reason === "refund" &&
          entry.delta === 3 &&
          entry.actor_id === "ops:jane" &&
          entry.note === "Partial back failure goodwill",
      ),
    ).toBe(true);

    const summary = await getUsageSummaryForUser(
      "user-1",
      "month",
      new Date("2026-06-10T15:00:00.000Z"),
    );
    expect(summary.spentInPeriod).toBe(0);
    expect(summary.entries.some((entry) => entry.reason === "refund")).toBe(
      true,
    );
  });

  it("rejects negative refunds and overdraft adjustments", async () => {
    await ensureCreditWallet("user-1", new Date("2026-06-10T12:00:00.000Z"));
    tables.wallets[0]!.balance = 2;

    await expect(
      adjustUserCredits({
        userId: "user-1",
        delta: -1,
        reason: "refund",
        note: "bad refund",
        actorId: "ops:jane",
      }),
    ).rejects.toMatchObject({ message: "Refunds must add credits." });

    await expect(
      adjustUserCredits({
        userId: "user-1",
        delta: -5,
        reason: "adjustment",
        note: "clawback",
        actorId: "ops:jane",
        periodKey: "2026-06",
      }),
    ).rejects.toMatchObject({
      message: "Not enough credits for this adjustment.",
    });
  });

  it("records pending charge on settle failure then cancels orphan outbox", async () => {
    await ensureCreditWallet("user-1", new Date("2026-06-10T12:00:00.000Z"));

    const failed = await settleGenerationSlot({
      userId: "user-1",
      tool: "flat_lay",
      generationId: "gen-pending-1",
      imageSlot: "output",
      amount: 2,
    });
    expect(failed.ok).toBe(false);
    expect(tables.outbox).toHaveLength(1);
    expect(tables.outbox[0]?.status).toBe("pending");

    const first = await reconcileUnchargedOutputs("user-1");
    expect(first).toEqual({
      attempted: 1,
      charged: 0,
      pending: 0,
      cancelled: 1,
    });
    expect(tables.outbox[0]?.status).toBe("cancelled");
    expect(tables.wallets[0]?.balance).toBe(STARTER_CREDIT_BALANCE);

    const second = await reconcileUnchargedOutputs("user-1");
    expect(second).toEqual({
      attempted: 0,
      charged: 0,
      pending: 0,
      cancelled: 0,
    });
  });
});
