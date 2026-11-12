# AI Caption Generation — Plan

**Flat Lay + On-Model + Image Reference shipping:** one Generate click, hybrid vision + optional stored metadata, shared resolve (`resolveCaptionContext`), Route Handler `POST /api/captions/generate`, Generate on the far right of the Post/Story row. **Pricing:** 1 credit per Generate/Regenerate (`ai_caption` tool; Pro free at reserve).

**Three system prompts (same writing philosophy):** Flat Lay = packshot product focus; On-Model = selected garments + light outfit/occasion; Image Reference = selected garments + light lifestyle/scene (never sell the location/furniture/décor).

On-Model uses post-sheet output image(s) (front and/or back URL → same generation). Image Reference uses output URL only (no reference image in vision). Optional `generation_note` / project name / selected top/bottom slots; multi-image = one request / one caption.

Still later: Alternatives, Copy polish. (No separate caption-side detect for On-Model / Image Reference — vision on sheet outputs is enough.)

Related: [prepare-content.md](prepare-content.md)

---

## Why parked

AI caption grew beyond a single Generate button. It needs:

- Resolve product metadata from selected images
- Vision detection when metadata is missing (On-Model / Image Reference)
- Re-resolve / re-detect when the user adds or removes images in the sheet
- Selling-focused caption copy
- Generate / Regenerate / Alternatives / Copy
- Route Handler API (not server actions)
- **Platform-aware generate** for customise-each-channel (one service + `platform` param; write only the active channel’s caption)

Build that as its own project once the push sheet is otherwise complete.

---

## Caption purpose

Captions are **selling copy**: describe what is being sold. Include price **only** when a real price is provided—never invent one. The user always edits after AI drafts.

**Price (open):** Pakpush has no product price field on Flat Lay / On-Model / Image Reference today. Decide later whether price is:

- An optional field the user types in the push sheet before Generate, or
- Omitted from AI input (user adds price manually after generate)

---

## Transport (locked)

- Next.js **Route Handlers** under something like `app/api/captions/`
- AI logic in `lib/ai/caption/` (or similar)—not inside Buffer UI components
- Zod-validated request bodies; structured JSON errors
- Auth: require current user
- Client: fetch / React Query from the push sheet

---

## How product information is gathered

Treat caption context as **derived from the current selected images**, not frozen at sheet open.

```
Selected imageUrls
  → Resolve each URL to a generation row (no AI)
  → If Flat Lay with stored detection: use stored metadata
  → If On-Model / Image Reference / unknown / incomplete: caption-side vision detect
  → CaptionProductContext
  → Caption generator
```

Any **add / remove / change** of images in the sheet invalidates context → re-resolve → detect if still incomplete.

### Flat Lay (`flat_lay_generations`) — rich

Pass through when resolved:

- Selected output image URL(s)
- `product_category`
- `product_type`
- `generation_note`
- `background_preset` (optional; don’t force into caption unless useful)
- `detection_json` / multi-product payload (stored facts only)
- `projects.name` via `project_id`
- Source garment / `product_image_urls` if useful; prefer selected **output** images for caption grounding

### On-Model (`on_model_generations`) — image-first

- Primary: output image URL(s)
- Optional: `generation_note`, `projects.name`
- No product category/type → **caption-side vision detect** before generate

### Image Reference (`image_reference_generations`) — image-first

- Primary: `output_url` only (not `reference_image_url`)
- Optional: `generation_note`, `projects.name`, selected top/bottom slots (same as On-Model)
- Lifestyle/scene context is for caption tone only — products remain what is sold

### Campaign

**Out of scope** for this caption plan.

### Not available today

- Dedicated seller product description for Studio tools
- Materials, discounts, shipping, catalog price fields
- Product context currently on the push sheet (sheet only gets `imageUrls` today)

---

## Caption input contract

Normalized payload after resolve/detect:

| Field | Required? | Purpose |
| --- | --- | --- |
| `productImageUrls` | Yes (≥1 public URL) | Visual appearance |
| `productCategory` | Prefer when known | Flat Lay stored or detector |
| `productType` / name-like label | Prefer when known | Flat Lay type, project name, or detector |
| `productDetails` | No | generation note, subtype, multi-product facts |
| `price` | No | Only if user/system provides a real value |
| `instructions` | No | Optional user direction |
| `productDescription` | No | None in Studio today; omit |
| `platform` | Prefer for per-channel generate | Buffer channel `service` (e.g. `instagram`, `facebook`, `linkedin`) |
| `existingCaption` | No | Current channel caption when regenerating / adapting |

**Never invent:** materials, discounts, shipping, price, or features not in context.

---

## Original Phase 2 build steps (resume later)

### Step 1 — Decide what information the AI needs

Done as research above. Documented here; not implemented in product docs as “active” Phase 2.

### Step 2 — Build the caption generation backend

- Route Handler(s) under `app/api/captions/`
- Receive product context + optional instructions
- Validate input
- Build prompt
- Call OpenAI
- Return caption
- Handle errors without clearing the user’s existing caption
- Keep AI logic separate from the push sheet

Conceptual:

```ts
generateProductCaption({
  productImageUrls,
  productCategory,
  productType,
  productDetails,
  price,
  instructions,
  platform, // e.g. "instagram" — same service, not a separate AI stack
  existingCaption,
});
```

Also needed: resolve-by-image-URL helper + detect-when-needed helper used by the route.

Do **not** create separate Instagram / Facebook / LinkedIn AI services — pass `platform` into this one generator.

### Step 3 — Write the AI prompt

Instruct the model to:

- Write natural selling copy focused on the product
- Avoid exaggerated marketing language
- Avoid inventing product information, prices, discounts, materials, features, availability, shipping
- When `platform` is set: adapt tone/length/style to that network **without inventing product details**
- Return only the caption (no explanations)

Example tone (no invented materials/price):

> Meet your new everyday companion. A simple addition to your collection that brings your look together. ✨

### Step 4 — Add Generate Caption button

Near the caption editor:

1. Read current product context (resolve/detect as needed)
2. Call caption route
3. Loading state; disable button; prevent duplicate clicks
4. Don’t clear existing caption while generating
5. On success, put caption in editor; on failure, keep existing caption

In **customise each channel** mode, Generate targets the **active** channel only (see Step 9).

### Step 5 — Add Regenerate Caption

- Fresh variation with same product context
- Replace only after success
- If user manually edited (`Edited` badge / baseline), confirm: “Replace your current caption with a new version?”

### Step 6 — Add Alternative Captions

- One call returns three options (e.g. natural / promotional / short)
- User picks one → fills editor

### Step 7 — Add Copy Caption

- Copy current editor text to clipboard
- Brief “Copied” confirmation

### Step 8 — Test the workflow

| Test | Expected |
| --- | --- |
| Generate | Caption appears in editor |
| Flat Lay with stored metadata | Uses category/type/notes; no unnecessary re-detect |
| On-Model / Image Reference | Detect runs; caption still works |
| Generate with incomplete info | No invented details |
| Add/remove images then Generate | Context refreshed; re-detect if needed |
| Regenerate | Different caption |
| Alternatives | Three options; select fills editor |
| Manual edit | Changes preserved; regenerate confirms |
| Copy | Copies latest editor text |
| AI failure | Existing caption remains |
| Rapid Generate clicks | Duplicate requests prevented |

### Step 9 — Platform-specific generate (Phase 3 Step 5, parked here)

**From Prepare Content Phase 3 Step 5.** Connect AI caption generation to individual channels after Steps 1–4 of this parked plan exist.

Behaviour:

- Generate Instagram / Facebook / LinkedIn (etc.) captions for the **active** customise tab only
- Reuse `generateProductCaption` — pass `platform` from the active Buffer channel’s `service`
- Also pass product context, selected product image(s), optional `existingCaption`, optional `instructions`
- Prompt adapts writing style to the platform; never invents product details
- On success: write only `draftsByChannelId[activeChannelId].caption` / `captionsByChannelId` — other channels unchanged
- Shared mode (not customise): Generate may fill the shared caption as today
- UI: Generate / Regenerate near the customise caption header (avatar + platform + account)

Do **not** create three separate AI services.

Conceptual:

```ts
generateProductCaption({
  productImageUrls,
  productCategory,
  productType,
  productDetails,
  price,
  instructions,
  platform: "instagram",
  existingCaption,
});
```

| Test | Expected |
| --- | --- |
| Generate on Instagram tab | Only Instagram draft caption changes |
| Switch to Twitter then Generate | Twitter updates; Instagram draft preserved |
| Platform style | Tone differs by `platform`; facts stay grounded |
| No separate services | One caption route/service with `platform` param |

---

## Implementation checklist

- [x] Resolve selected image URLs → Flat Lay generation metadata (optional hints)
- [x] Shared resolve for Flat Lay + On-Model (front/back output URLs)
- [x] Caption input schema + `POST /api/captions/generate` (optional `platform`, `existingCaption`)
- [x] Three studio system prompts (Flat Lay packshot; On-Model selected garments + light occasion; Image Reference selected garments + light lifestyle)
- [x] Generate Caption button (far right of Post/Story row) + loading / error behavior
- [x] Platform param for active customise channel (same service)
- [x] Image Reference resolve (output_url + top/bottom hints; no reference image in vision)
- [x] Credit charge: 1 credit per Generate/Regenerate (`ai_caption`, reserve → settle / release)
- [x] Regenerate (unlimited) with confirm when caption was manually edited
- [ ] Three alternatives + select
- [ ] Copy caption
- [ ] Broader QA across studios / image changes

---

## Current codebase anchors

- Push sheet: `features/buffer/components/buffer-post-sheet.tsx` (props: `imageUrls` only today)
- Caption UI: `features/buffer/components/buffer-post-caption.tsx` (customise header: avatar + platform + account)
- Channel mark: `features/buffer/components/buffer-channel-avatar.tsx`
- Sheet state: `hooks/buffer/use-buffer-post-sheet.ts` (`editSeparately`, `activeChannelId`, `draftsByChannelId`, `captionsByChannelId`)
- Channel drafts: `features/buffer/lib/buffer-channel-draft.ts`
- Publish image list: `services/buffer/list-studio-publish-images.service.ts` / `lib/buffer/studio-publish-images.ts`
- Caption AI: `lib/ai/caption/` (`resolve-caption-context.ts`, `match-caption-sources.ts`, `generate.ts`)
- Flat Lay detection reference: `lib/ai/flat-lay/detect-product.ts`
- Text AI client pattern (reference only): `lib/ai/apply-ai/client.ts`
