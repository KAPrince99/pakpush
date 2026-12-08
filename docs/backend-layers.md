# Backend Layers

Status: **Rule (V1)**. Applies to all new backend code. Existing code is migrated toward this as it's touched.

Goal: every capability can later be called by a user in the UI, an external API client, or an AI agent, without rewriting the logic.

---

## The rule

**Services decide what happens. Adapters decide who is asking and in what shape.**

- `services/*` holds all domain logic: credits, generation rules, publish rules, ownership checks.
- Server Actions (`actions/*`) and Route Handlers (`app/api/*`) are thin adapters. They authenticate, parse input, call one service, and map the result. They contain no business logic.

---

## Layers

| Layer | Location | Purpose |
| --- | --- | --- |
| Services | `services/*` | Domain logic. `server-only`. Takes an `Actor`. Throws `AppError`. No knowledge of HTTP, `FormData`, cookies, or Next.js APIs. |
| Server Actions | `actions/*` | UI mutations from our own React tree. Session auth. Returns `ActionResult`. |
| Route Handlers | `app/api/*` | Public HTTP endpoints. Webhooks, queue consumers, third-party callbacks, external and agent-facing APIs, polling reads, binary responses. |
| Server Components | `app/**/page.tsx` and layouts | Page reads. Call services directly. |

---

## Where each kind of work goes

| Work | Goes in | Reason |
| --- | --- | --- |
| Domain logic | Service | The only layer every caller shares. |
| Page reads | Server Component → service | Next.js recommends fetching from the source in Server Components. Actions run sequentially, so they're wrong for reads. |
| UI mutations (save, delete, retry, create) | Server Action | Built-in pending state, revalidation, and `refresh()`. Not part of the public surface. |
| Client polling (e.g. generation status) | Route Handler `GET` | Stable URL that TanStack Query can poll. |
| Long AI jobs | Action or route enqueues → service writes the row and sends the queue message | Keeps the request short. Long work runs in the queue consumer. |
| Queue consumers | Route Handler | Vercel Queues calls them over HTTP. The body only calls a service. |
| Webhooks, third-party callbacks | Route Handler | Must be public URLs. |
| Agent and external APIs | Route Handler under `app/api/v1/*` | Public URL with API-key or bearer auth. |
| Binary downloads (PDF, exports) | Route Handler | Returns raw bytes. |

Also a Route Handler when a capability must exist outside the UI, even if the UI doesn't need it yet.

---

## Must / must not

**Services**

- MUST be `server-only`.
- MUST take an `Actor` (or, until the actor type lands, an explicit `userId`) as the first argument. Services MUST NOT read the session themselves.
- MUST enforce ownership and limits. Adapters are not trusted to have done it.
- MUST accept an idempotency key for any operation that charges credits or creates external side effects. The adapter supplies it.
- MUST NOT import from `next/*`, read `FormData`, or return `Response` objects.

**Server Actions**

- MUST verify the session inside the action. Server Actions are reachable by direct POST.
- MUST validate input with Zod before calling a service.
- MUST return `ActionResult` via `runAction`.
- MUST NOT contain business logic.
- MUST NOT be used for data fetching.

**Route Handlers**

- MUST authenticate on every request. Public routes need explicit auth, not just being under `/api`.
- MUST validate the body and any query parameters with Zod.
- MUST return the standard error shape (below).
- MUST NOT contain business logic.
- MUST NOT be used for long-running work inside the request. Enqueue it.
- SHOULD be versioned when they are part of an external or agent-facing API (`app/api/v1/*`).

**Both**

- MUST build the same `Actor` shape from their auth source.
- MUST call the same service for the same capability. No duplicated logic in two adapters.

---

## The Actor (target shape)

```ts
export type Actor = {
  userId: string;
  kind: "user" | "agent" | "system";
  source: "ui" | "api" | "queue" | "webhook";
  scopes?: string[]; // undefined = full user access (today's behavior)
};
```

- Actions build it from the Clerk session with `source: "ui"`.
- Route Handlers build it from the session today, and from an API key or bearer token later.
- Services use `userId` for ownership and `source` for audit. When scopes are introduced, services call a check such as `requireScope(actor, "captions:generate")`.

---

## Errors

- Services throw `AppError` with a stable `code`.
- Adapters map errors to one shape:
  - Actions return `{ ok: false, error: { message, code } }` via `ActionResult`.
  - Route Handlers return `{ error: { message, code } }` with the matching HTTP status.
- Both use `toSafeError`. Never return raw error messages from unexpected failures.

---

## Current state and open items

- **Captions is the first reference vertical.** `POST /api/captions/generate` is a thin Route Handler over `generateCaptionForActor(actor, input, idempotencyKey)`. Domain resolve/match/hints live in `services/captions`. AI generate/prompts stay in `lib/ai/caption`. Idempotent replay uses `caption_operations` with client `Idempotency-Key`.
- **Buffer publish is the second reference vertical.** `POST /api/buffer/publishes` and `POST /api/buffer/publish-attempts/[id]/cancel` are thin Route Handlers over Actor-aware services. Request receipts live in `buffer_publish_requests`; operations/attempts remain the send ledger. Local history removal stays a Server Action and soft-hides via `hidden_at`.
- **Flat Lay create / retry / detect is the third reference vertical.** Studio UI and agents share Route Handlers only (`POST /api/flat-lay/generations`, `POST .../retry`, `POST /api/flat-lay/detect-products`, `GET .../generations/[id]`). No Server Actions for those three mutations. Services take `Actor` + `Idempotency-Key` (create/retry) via `flat_lay_operations`. Create accepts multipart (files or `productImageUrls`); the service input is URL-based.
- **On-Model create / retry is the fourth reference vertical.** Studio UI and agents share Route Handlers only (`POST /api/on-model/generations`, `POST .../retry`, `GET .../generations/[id]`). No Server Actions for create/retry (delete stays an action). Services take `Actor` + `Idempotency-Key` via `on_model_operations`. Create accepts multipart (files or slot URLs); the service input is URL-based. The Vercel Queue consumer and capacity claim stay unchanged.
- **Image Reference create / retry is the fifth reference vertical.** Studio UI and agents share Route Handlers only (`POST /api/image-reference/generations`, `POST .../retry`, `GET .../generations/[id]`). No Server Actions for create/retry (delete stays an action). Services take `Actor` + `Idempotency-Key` via `image_reference_operations`. Create accepts multipart (files or slot URLs); the service input is URL-based. Jobs stay on Next `after()` / dummy (no Vercel Queue).
- **Catalog CRUD + save generation as model is the sixth reference vertical.** Studio UI and agents share Route Handlers only (`GET/POST /api/catalog/items`, `GET/PATCH/DELETE /api/catalog/items/[id]`, `GET /api/user-models`, `GET/DELETE /api/user-models/[id]`, `POST /api/user-models/from-generation`). No Server Actions for these ops. Services take `Actor`; create and save-from-generation require `Idempotency-Key` via `catalog_item_operations` / `user_model_operations`. Catalog create/update accept multipart (file or `imageUrl`); the service input is URL-based. Save-as-model is Model Generation only (`model_generations`).
- **Virtual Try-On create / retry is the seventh reference vertical.** The `/studio` StudioShell workspace and agents share Route Handlers only (`POST /api/virtual-try-on/generations`, `POST .../retry`, `GET .../generations/[id]`). No Server Actions for create/retry (delete stays an action). Services take `Actor` + `Idempotency-Key` via `virtual_try_on_operations`. Create accepts multipart (model/glasses/top files, slot URLs, or preset refs for model and glasses); the service input is URL-based. Rows live in `virtual_try_on_generations` (project tool and credit tool `virtual_try_on`). Jobs stay on Next `after()` / dummy (no Vercel Queue). Legacy `generations` rows remain readable in Library as kind `try-on`.
- Shared `Actor` lives in `services/actors`. Captions, Buffer publish, Flat Lay, On-Model, Image Reference, Virtual Try-On, Catalog, and User Models build it via `createUiActor`. Other services still take `userId: string` until migrated.
- Most other user operations remain Server Actions. That split is acceptable. New agent/external capabilities should follow the Route Handler pattern under `app/api/` (later `app/api/v1/*`).
- Routes call `requireCurrentUser()` and actions call `syncCurrentUser()`. Confirm both enforce the same auth as more adapters migrate to `Actor`.
