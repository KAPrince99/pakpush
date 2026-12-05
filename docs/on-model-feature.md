# On-Model — Feature end to end

How On-Model works for a user, what we built, the hard problems we hit, how we solved them, and how generation flows through to social posting.

---

## What it is

**On-Model** is PakPush’ virtual outfit studio. A user picks or uploads a **person**, uploads **top and bottom garment photos**, and the system generates a **photorealistic full-body catalogue photo** of that same person wearing those clothes.

The look is locked by design: neutral front-facing pose, soft daylight, seamless warm ivory cyclorama. There are no pose / background / lighting pickers — the product is a consistent studio packshot of a dressed model, not a lifestyle scene.

- **Route:** `/on-model`
- **Catalog:** featured live image app (“Dress a model in a top and a bottom and generate one full-body photo.”)
- **Not:** Flat Lay (product-only packshot), Image Reference (lock someone else’s scene), or glasses Virtual Try-On

---

## User journey (end to end)

### 1. Enter the studio

Apps → **On-Model** (or `/on-model`). Signed-in only. Same studio chrome as the other image tools: project name, left session rail, center stage, right editor, toolbar with download and Buffer.

### 2. Choose a model

Two tabs:

- **Models** — six preset people (shared catalog with Image Reference)
- **Upload** — custom model photo (validated like other model uploads)

### 3. Upload garments

- **Top front** and **bottom front** are required
- **Top back** and **bottom back** are optional (they improve back-view fidelity when the user asks for front + back)

Generate stays off until model + both fronts are confirmed.

### 4. Choose output

- **Front** — one full-body shot
- **Front and back** — two shots; front and back can run in parallel and appear as the job progresses

### 5. Generate

Progress copy:

1. Getting things ready
2. Bringing your look to life
3. Almost there

Under the hood:

1. Create an `on_model_generations` row and a project (`tool: on_model`).
2. Upload model + garment images to storage; attach URLs.
3. **Enqueue** the job — production uses **Vercel Queue**; local/dev without queue credentials falls back to Next.js `after()`.
4. Worker **claims** capacity (Postgres RPC) so we don’t stampede OpenAI.
5. Build view-specific prompts (front always uses model + top front + bottom front; back uses back photos when present, otherwise fronts with infer-from-front rules).
6. Call OpenAI `images.edit` via `generateOnModel` at **1024×1280**, quality **`low`**, with an On-Model-specific retry policy.
7. Upload each output as it finishes (`output_url`, optional `output_back_url`).
8. Mark completed or failed with a typed error code.

The UI polls about every second while the job is active. Partial success is visible: front can land while back is still spinning.

### 6. Results in studio

- Center canvas shows the active view (front or back).
- With both outputs, the left rail becomes **Front / Back** thumbnails.
- **Download** names the file by view (`pakpush-on-model.jpeg` or `…-back.jpeg`).
- **Try again** on failure — or a full new create if the original failure was an upload (user must put the photos back on).
- **Regenerate** starts a new generation (keeps the project when one exists).
- **New project** resets the session.

### 7. Post to social (Buffer)

Toolbar **Buffer** opens the shared post sheet (same stack as Image Reference / Flat Lay):

1. Connect Buffer if needed.
2. Pick connected channels.
3. Caption, timing (queue / schedule).
4. Publish.

**Images sent:**

- Front-only job → the front result URL
- Front + back both ready → **both URLs** (`postImageUrls`), so Buffer can treat them as a multi-image post

**Per network:**

- **Instagram Story** — prepare masters to **1080×1920** (9:16). On-Model’s native **4:5** letterboxes into 9:16 with ivory pads.
- **Instagram Post and every other Buffer channel** (Twitter/X, LinkedIn, etc.) — prepare masters to **1080×1350** (4:5). On-Model’s native **4:5** (1024×1280) usually means a clean fill resize; other ratios use contain + ivory. Pad color `#F5F0E8` matches the ivory cyclorama. The post sheet can queue **Post** (feed) or **Story** (Instagram only). Reels stay on the global bucket list.

So “posting to social” in product terms is: **one Buffer connect → multiple channels**, with a shared Instagram-feed-sized master for all non-story sends. It is not a separate native Instagram/TikTok/etc. integration per network beyond what Buffer exposes.

### 8. Library

Completed On-Model jobs join the unified Library timeline. Detail view shows assets and outputs; **Open On-Model** rehydrates the studio (re-fetches images into the session). Delete removes the DB row and storage objects.

### 9. Refine (UI only)

Refine tab has a “What should change?” field and next-action chips (e.g. Flat lay, Wear glasses). **Not wired** to generate or navigate — placeholders for a later pass.

---

## What a user can do today

| Can do                     | Notes                                  |
| -------------------------- | -------------------------------------- |
| Preset or uploaded model   | Shared preset set with Image Reference |
| Top + bottom fronts        | Required                               |
| Optional garment backs     | Helps back generation                  |
| Front only or front + back | Parallel OpenAI calls when both        |
| See partial results        | Front may appear before back finishes  |
| Retry / regenerate         | Retry can finish only missing views    |
| Download current view      | Front or back filename                 |
| Post via Buffer            | Multi-image when both outputs exist    |
| Library open / delete      | Full lifecycle                         |

| Cannot do yet                                  | Why                                  |
| ---------------------------------------------- | ------------------------------------ |
| Change pose, background, lighting              | Locked catalogue look in the prompt  |
| Apply refine / change prompt                   | UI only                              |
| Jump to Flat Lay / other tools from Next chips | Stubs                                |
| Run two On-Model jobs at once                  | Cap: one active job per user         |
| Pick Instagram story vs reel                   | Global Buffer limitation — feed only |
| Edit an output in place                        | Always create/retry pipeline         |

---

## What we built (system shape)

| Layer    | What exists                                                                                                      |
| -------- | ---------------------------------------------------------------------------------------------------------------- |
| UI       | `features/on-model/` — workspace, model panel, garment slots, output choice, results, refine stub, Zustand store |
| Hooks    | create / retry `fetch` `/api/on-model/*`; poll / open-from-library / delete / studio generate orchestration      |
| Routes   | `app/api/on-model/` — create, retry, GET status (sole adapter for create/retry)                                  |
| Actions  | delete server action only                                                                                        |
| Services | Actor create/retry + `on_model_operations`; CRUD + claim/capacity; live/dummy; enqueue                           |
| Queue    | `app/api/queues/on-model-generation` — Vercel Queue consumer (`maxDuration` 300s)                                |
| AI       | `features/on-model/prompt.ts` + `generateOnModel` on the shared OpenAI provider                                  |
| DB       | `027`–`029` generations + claim; `061_on_model_operations.sql` idempotency                                       |
| Library  | Merged list kind `on-model`, detail, open, delete                                                                |
| Social   | Shared `StudioToolbar` → Buffer post sheet → publish service → feed-size prep for all channels (story 9:16 on IG) |

---

## Decisions we made

**Reuse StudioShell.** Same chrome and Buffer path as other image studios so download/posting/progress feel familiar.

**Heavier than Flat Lay on purpose.** On-Model uses **Vercel Queue + DB capacity claims** because jobs are longer, can fire **two** OpenAI edits, and were stomping rate limits without governance. Flat Lay later chose the lighter `after()` path deliberately.

**One active job per user; ~4 concurrent OpenAI calls globally.** Stops pile-ups; `claim_on_model_generation` + advisory lock; stale claims reclaim after ~150s.

**Quality `low`, size `1024×1280`.** Cost/latency vs max fidelity; 4:5 matches catalogue framing and Instagram feed. Env `GENERATION_QUALITY` does not override On-Model.

**Prompt-locked look, not UI controls.** Consistency of the ivory cyclorama and front-facing pose mattered more than a settings matrix for v1.

**Front prompt always three images.** Model + top front + bottom front. Backs never enter the front edit (keeps the front shot stable).

**Back view is “smart refs.”** Prefer real back photos; otherwise infer from fronts with rules that forbid cheap horizontal flips and identity/garment drift.

**Partial success is a feature.** Save each view as it completes; retry only regenerates what’s missing (`planOnModelViews`).

**Dummy mode for local.** Default generation mode can complete without OpenAI so UI and Library flows stay testable.

---

## Challenges and how we solved them

**Garment fidelity vs “AI fashion.”** Long role-tagged prompts: which image is the person, which is the top, which is the bottom; do not redesign; do not copy the model’s own clothes; if a garment photo is worn or on a hanger, use **only the garment appearance**.

**Identity drift.** Explicit “same person, not a lookalike” block so the output doesn’t become a generic model.

**Top + bottom in one edit.** Multi-image `images.edit` with strict ordinal roles instead of two separate try-on passes.

**Back without back photos.** Infer-from-front language with constraints; optional back uploads when the user has them.

**OpenAI rate limits / flaky provider.** Dedicated On-Model retry policy (bounded retries, backoff). Exhaustion surfaces as busy → queue can delay and retry. Moderation failures are **not** auto-retried at the provider (user must change photos) — avoids burning retries on content policy.

**Concurrent workers double-running the same job.** Idempotent queue keys (`id:updated_at`) + Postgres claim so only one worker owns a generation’s OpenAI slots.

**Huge uploads / network errors.** Inputs resolved through a shared downscale path (long edge 1280, JPEG quality 82) before the provider call. Output save retries a few times before failing as `save`.

**Upload-failed jobs.** Retry refuses a silent re-run with missing assets; user must upload again and create fresh.

**Front/back asymmetry.** Messaging and retry plan call out when front saved but back failed so the user isn’t starting from zero.

**Instagram letterboxing.** Native 4:5 masters so Buffer’s Instagram feed export can usually fill-resize to 1080×1350; pad color matches the studio when padding still happens.

**Local vs production queue.** Missing Vercel queue credentials in local → warn once and run via `after()` so developers aren’t blocked.

---

## Impact on the rest of the product

| Shared layer              | On-Model’s footprint                                                                            |
| ------------------------- | ----------------------------------------------------------------------------------------------- |
| Studio shell              | Full consumer of toolbar, editor, result canvas, progress                                       |
| Image Reference           | Preset model IDs; Buffer UI components reused                                                   |
| Projects / auth / apps    | `on_model` tool, protected `/on-model`, featured catalog card                                   |
| OpenAI provider           | Dedicated `generateOnModel` + on-model retry policy                                             |
| Library                   | Own kind in merged timeline, detail, delete batching                                            |
| Buffer / Instagram export | Multi-image posts; 4:5 feed masters for all channels; IG stories use 9:16                        |
| Flat Lay (later)          | Modeled after On-Model UI patterns but **without** the queue — On-Model set the “heavy job” bar |

---

## Architecture map (for engineers)

```
Apps → /on-model → OnModelWorkspace (StudioShell)
  → useOnModelStudioGenerate
  → POST /api/on-model/generations (Idempotency-Key)
  → createOnModelGenerationForActor + on_model_operations
  → enqueueOnModelGeneration
       → Vercel Queue (prod) or after() (local fallback)
  → processLiveOnModelGeneration
       → claim capacity
       → planOnModelViews (front / back)
       → build prompts (features/on-model/prompt.ts)
       → provider.generateOnModel (1024×1280, quality low)
       → save output_url / output_back_url
  → UI polls getOnModelGenerationQuery (agents: GET /api/on-model/generations/[id])
  → StudioToolbar → BufferPostSheet → Buffer publish
       → ensureInstagramExportImageUrls (story on IG; feed elsewhere)
  → Library lists / opens / deletes
```

Key folders: `features/on-model/`, `hooks/on-model-generations/`, `app/api/on-model/`, `actions/on-model-generations/` (delete), `services/on-model-generations/`, `app/api/queues/on-model-generation/`, migrations `027`–`029`, `061`.

---

## Current status

**Shipped:** full live On-Model — presets + upload, top/bottom (+ optional backs), front or front+back, queue + capacity, Library, download, Buffer multi-channel posting (Instagram feed-ready).

**Still open:** refine / change-prompt wiring, next-action chips into other studios, Instagram story/reel choice (global), unused progress ETA constants, unify image sizes across all tools as a product-wide follow-up.
