# Agent tool function audit

Status: **readiness check**. This is not an implementation pass.

The incoming in-app agent still uses the seven lab tools in [`agent-lab/src/tools.ts`](../agent-lab/src/tools.ts). Those tools currently run on mock data. Pakpush already has most domain services. It does not yet have agent adapters, a Claude loop, or `POST /api/agent`.

Product rules stay the same:

- One shared caption for every selected channel
- The agent never posts
- The seller approves in the existing Buffer sheet

Agent tools must call services directly. They must not HTTP-call our own routes. See [`docs/backend-layers.md`](./backend-layers.md).

## Verdict

The seven tools can be implemented against existing services. None of the seven app wrappers exist yet.

A full caption → draft loop cannot finish on dummy On-Model output. Dummy files are `/dummy/front.jpeg`, and caption/draft schemas require public HTTPS image URLs.

## Tool-by-tool findings

### 1. `list_catalog_items`

| | |
| --- | --- |
| Lab contract | No input. Returns `{ items: [{ id, name, type, imageUrl }] }` |
| Real function | `listCatalogItemsForActor(actor)` in [`services/catalog/catalog-item.service.ts`](../services/catalog/catalog-item.service.ts) |
| Also available | `getCatalogItemForActor(actor, itemId)` |
| Status | Ready to wrap |

Real catalog fields already match the lab: `id`, `name`, `type` (`product` / `top` / `bottom`), `imageUrl`. Real IDs are UUIDs. Catalog `imageUrl` is an absolute storage URL from `uploadCatalogItemImage`.

Gap: the agent wrapper is not written. Empty catalog should return a clear tool error so Claude asks the seller to upload items.

### 2. `list_models_and_backgrounds`

| | |
| --- | --- |
| Lab contract | No input. Returns preset models `{ id, name }` and backgrounds `{ id, label, kind: preset \| scene }` |
| Real data | Models: [`IMAGE_REFERENCE_MODEL_IDS`](../features/image-reference/constants.ts). Background presets: [`STUDIO_BACKGROUND_PRESET_IDS`](../features/studio-shell/generation-options.ts). Scenes: [`ON_MODEL_BACKGROUND_SCENES`](../features/on-model/background-scenes.ts) |
| Status | Needs a new helper |

There is no `listModelsAndBackgrounds` service.

On-Model create currently accepts only these preset model IDs: `amani`, `sade`, `ayo`, `diego`, `ren`, `iris`. Those match the lab model list. [`MODEL_CATALOG`](../features/models/catalog.ts) has extra portraits (`amara`, `malik`, …). The On-Model create schema rejects those as `modelRef` when `modelSource` is `preset`.

User models exist via `listUserModelsForActor`, but [`features/on-model/generation-input.ts`](../features/on-model/generation-input.ts) only sends a built-in preset or an uploaded model file. First agent pass should list the six On-Model presets only.

Lab backgrounds `ivory`, `white`, `soft_grey`, `yellow-lamp`, and `shutter-street` are real IDs. The app also has `terracotta`, `soft_black`, and six more scenes. Default `ivory` is valid.

### 3. `list_channels`

| | |
| --- | --- |
| Lab contract | No input. Returns `{ channels: [{ id, service, name }] }` |
| Real function | `listBufferChannels(userId)` in [`services/buffer/buffer-post.service.ts`](../services/buffer/buffer-post.service.ts) |
| Also available | `hasBufferConnection(userId)` |
| Status | Ready to wrap |

Real channels also include `organizationName` and optional `avatar`. The lab fields are enough for the agent.

Gaps: no Actor wrapper. Disconnected Buffer or an empty channel list must return a clear tool error. Channel IDs come from Buffer, not the lab mocks `ch_instagram` / `ch_facebook`.

### 4. `start_on_model_generation`

| | |
| --- | --- |
| Lab contract | `{ modelId, topItemId?, bottomItemId?, backgroundId? }` → `{ jobId, status }` |
| Real function | `createOnModelGenerationForActor(actor, input, idempotencyKey)` |
| Real input | URL/slot based: `modelSource`, `modelRef`, `modelImageUrl`, `topFrontUrl` / `bottomFrontUrl` (and optional backs), `backgroundPreset` or `backgroundSceneId` |
| Status | Needs an adapter |

The create service already enforces ownership, credits, idempotency, and “at least one garment photo.”

The adapter must:

1. Load catalog items by ID with `getCatalogItemForActor`
2. Reject a `top` slot that is not `top` or `product`, and a `bottom` slot that is not `bottom`
3. Map catalog `imageUrl` onto `topFrontUrl` / `bottomFrontUrl`
4. Resolve `modelId` to `modelRef` + `modelImageUrl` (`getModelById` already does this in the On-Model route)
5. Map `backgroundId` to `backgroundPreset` or `backgroundSceneId`
6. Mint an idempotency key
7. Return the real generation UUID as `jobId`

Garment URLs in [`createOnModelGenerationInputSchema`](../schemas/on-model/on-model-generation.schema.ts) must be absolute URLs. Relative model paths such as `/models/Amani.png` are allowed only for `modelImageUrl`.

URL/file resolution currently lives in [`app/api/on-model/generations/route.ts`](../app/api/on-model/generations/route.ts), not a shared helper. The agent adapter should not reuse that FormData parser. It should resolve IDs, then call `createOnModelGenerationForActor`.

`resolvePresetModel` in [`services/user-models/user-model.service.ts`](../services/user-models/user-model.service.ts) can find built-in or user models, but create still validates preset IDs against the six On-Model IDs.

### 5. `get_generation_status`

| | |
| --- | --- |
| Lab contract | `{ jobId }` → `{ jobId, status, outputUrl, error }` |
| Real functions | `getOnModelGenerationById(generationId, userId)` + `toOnModelGenerationView` |
| Status | Ready to wrap |

Real statuses already match: `pending`, `processing`, `completed`, `failed`. Real job IDs are UUIDs.

Gaps:

- No `getOnModelGenerationForActor`. The adapter must pass `actor.userId`. Calling `getOnModelGenerationById` without `userId` skips the ownership filter.
- The view also has `outputBackUrl`. The lab tool returns one `outputUrl`. First pass can keep the front image, or include both if `outputChoice` is `front_and_back`.

Live jobs can outlast one HTTP request. If status is still `processing`, the agent should say the job is running and stop, not block for minutes.

### 6. `generate_caption`

| | |
| --- | --- |
| Lab contract | `{ jobId }` → `{ caption, sharedAcrossChannels: true }` |
| Real function | `generateCaptionForActor(actor, { imageUrls, platform?, instructions? }, idempotencyKey)` |
| Status | Needs an adapter |

The caption service already charges 1 credit and requires an idempotency key.

The adapter must:

1. Load the completed job for this seller
2. Refuse if status is not `completed` or `outputUrl` is missing
3. Call caption **once** with the public output URL
4. Return that one caption for every channel

Blocker: [`generateCaptionInputSchema`](../schemas/caption/generate-caption.schema.ts) requires `isPublicImageUrl` (HTTPS, not localhost). Dummy On-Model output is [`/dummy/front.jpeg`](../features/on-model/constants.ts). `new URL("/dummy/front.jpeg")` fails that check.

A full caption test needs `GENERATION_MODE=live`, or an already completed live On-Model image.

### 7. `prepare_post_draft`

| | |
| --- | --- |
| Lab contract | `{ jobId, channelIds, caption, when: now \| schedule }` → `{ status: waiting_for_approval, draftId }` |
| Real function | `savePrepareContentDraft(userId, input)` |
| Status | Needs an adapter |

The save service already persists drafts the seller can open from `/drafts` or the Buffer sheet. `BufferPostSheet` can hydrate a saved draft.

The adapter must:

1. Load the completed job and confirm selected channel IDs against `listBufferChannels`
2. Build one shared channel payload: same image URLs, same caption, `editSeparately: false`
3. Map `when` onto each channel `mode`
4. Save and return `waiting_for_approval` plus the real draft UUID
5. Never call [`POST /api/buffer/publishes`](../app/api/buffer/publishes/route.ts)

Gaps:

- No Actor wrapper; the service takes `userId`
- Draft channel schema also needs `format`, `music`, `firstComment`, `collaborators`, and `scheduledAt`
- `when: "schedule"` has no `scheduledAt` in the lab tool. The adapter should save schedule intent and leave the exact time for the seller in the sheet, unless a later tool adds a datetime
- Draft images must be public HTTPS URLs, same dummy-output blocker as captions
- Saved draft `status` is `"draft"`. `waiting_for_approval` is an agent-facing result, not a database status

## Shared pieces still missing

These are not tools. The in-app agent cannot run without them.

| Piece | Current state |
| --- | --- |
| `createAgentActor` | Missing. [`services/actors`](../services/actors) exports `createUiActor` only. `ActorKind` already includes `"agent"`. |
| App `ANTHROPIC_API_KEY` | Missing from [`lib/env/server.ts`](../lib/env/server.ts) and [`.env.example`](../.env.example). The key currently lives only in `agent-lab/.env`. |
| `@anthropic-ai/sdk` in the app | Not in the root [`package.json`](../package.json). It is only in `agent-lab`. |
| App Claude loop and tool registry | Missing. The working loop is [`agent-lab/src/loop.ts`](../agent-lab/src/loop.ts). |
| Agent Route Handler | Missing. There is no `app/api/agent` or `app/api/v1/agent`. Backend layers prefer `app/api/v1/*` for agent-facing APIs. |
| Chat wiring | [`AgentChatShell`](../features/apps/components/agent-chat-shell.tsx) is local-only. Send does not call Claude. |

## Readiness buckets

### Ready to wrap

Domain functions already exist. Each still needs a thin agent tool wrapper.

- `list_catalog_items` → `listCatalogItemsForActor`
- `list_channels` → `listBufferChannels` / `hasBufferConnection`
- `start_on_model_generation` → `createOnModelGenerationForActor` after ID-to-URL mapping
- `get_generation_status` → `getOnModelGenerationById` + `toOnModelGenerationView`
- `generate_caption` → `generateCaptionForActor` after job lookup
- `prepare_post_draft` → `savePrepareContentDraft` after job and channel mapping

### Needs a new adapter or helper

- `list_models_and_backgrounds` helper from On-Model presets, studio background presets, and scenes
- Catalog ID → garment URL mapping for On-Model create
- Preset model ID → `modelImageUrl` mapping
- `jobId` → completed output URL mapping for caption and draft
- Actor wrappers where services still take `userId`: channel list, generation read, draft save
- Idempotency keys for On-Model create and caption generate

### Blockers before a full live loop

- Dummy On-Model output is not a public HTTPS URL, so caption and draft fail in default local dummy mode
- App Anthropic env and SDK are missing
- `createAgentActor` is missing
- There is no publish tool, and there must not be one

Changing dummy generation URLs is required before the first dummy caption/draft test. Live mode, or an already completed live On-Model image, can unblock that test without changing dummy files.

## What is already in place for later UI

- Push chat dock on signed-in sidebar pages, not studio tools
- `/drafts` list, open, and delete
- `BufferPostSheet` can open with `initialDraft` and `hydrateFromDraft`

Those surfaces are ready for a later pass that saves a real draft and opens the sheet. They do not make the tools live.

## Out of scope for this audit

- Implementing tools, Claude, or the agent route
- Flat Lay, Image Reference, and Virtual Try-On tools
- Posting from chat or Drafts without the sheet
