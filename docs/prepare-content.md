# Prepare Content — Implementation Roadmap

Upgrade the existing publishing flow. Do not rebuild it from scratch.

We go through this plan **phase by phase**.

---

## Existing foundation

Keep the current push sheet and publishing integration.

Current flow:

1. User generates an image in Studio.
2. User clicks **Post to socials**.
3. A push sheet opens with:
   - Generated image
   - Caption
   - Connected Buffer channels
   - Add more channels button
   - Queue or Schedule option
4. User selects the publishing option.
5. User clicks the button and the post is sent to Buffer.

That is the foundation we upgrade.

---

## Scope decision (V1)

Keep V1 focused on **regular image posts** — that is what the existing Buffer integration supports.

Do **not** add Reels or video publishing as part of this upgrade. Instagram Stories for still images are supported separately.

Complete these six phases before moving on to more advanced features.

---

## Build order

| Order | Feature | Priority |
| --- | --- | --- |
| 1 | Improve existing image and caption editing | High · Done |
| 2 | AI caption generation and alternatives | Deferred · [parked](ai-caption-parked.md) |
| 3 | Platform-specific captions | High · Next |
| 4 | Platform previews | High |
| 5 | Save as draft | High · Done |
| 6 | Connect Post now + Schedule (no Buffer queue) | High · Done |

---

## Phase 1 — Improve the existing push sheet

**Goal:** Make the current sheet more useful without changing its basic workflow.

**Implement:**

1. Make the image preview larger and clearer. — Done (larger preview, aspect ratio preserved, skeleton loading, error state)
2. Allow users to remove or replace the selected image. — Done (Remove image + Add/Choose image via reusable `StudioOutputPicker`; duplicate confirm; no separate Change)
3. Allow users to edit the caption before publishing. — Done as Phase 1 Step 4 (`StudioPromptInput`, char count, Edited badge; empty captions allowed)
4. Preserve image and caption edits while using the sheet. — Done as Phase 1 Step 5 (in-session draft lock; latest-publish hydrate does not overwrite user edits; close/reopen persistence is Phase 5)
5. Update publishing validation. — Done as Phase 1 Step 6 (field-adjacent image/channel/caption/schedule errors; prune stale channels; Queue/Schedule stay disabled until valid)
6. Add a regenerate caption button. — Moved to Phase 2
7. Allow users to generate alternative captions. — Moved to Phase 2

**Result:** Users can properly prepare their post instead of simply accepting the default image and caption.

**Status:** Phase 1 Steps 1–6 done; regenerate/alternatives continue in Phase 2; permanent draft save is Phase 5

---

## Phase 2 — Add AI caption generation

**Status:** Deferred

AI caption needs resolve/detect (Flat Lay metadata vs On-Model / Image Reference image-first), refresh when images change in the sheet, selling-focused prompts, and Route Handlers. That is too large to build mid–Prepare Content.

Continue with **manual** captions for Phases 3–6. Full parked steps, input mapping, and checklist: [ai-caption-parked.md](ai-caption-parked.md).

**Original goal (unchanged when resumed):** Help sellers write better product captions (Generate / Regenerate / Alternatives / Edit / Copy) without inventing prices, materials, discounts, or unsupported features. When resumed, also support a `platform` parameter so one caption service can generate for the active Buffer channel (Phase 3 Step 5).

---

## Phase 3 — Add platform-specific captions

**Goal:** Allow users to prepare different captions for different social platforms.

Currently the push sheet has one caption and multiple selected channels.

Upgrade this so that **each selected channel can have its own caption**.

Example:

```
Prepare your social posts
Summer handbag launch
Selected product image

Instagram · Selected
Introducing our new everyday handbag. Simple, elegant and made to
complement your style. ✨
Instagram caption · editable

Facebook · Selected
Meet your new everyday favourite. Discover a handbag designed to
fit effortlessly into your day.
Facebook caption · editable

LinkedIn · Selected
Introducing our latest handbag collection, bringing together
thoughtful design and everyday functionality.
LinkedIn caption · editable
```

Each platform's caption should be independently editable. Changing Instagram's caption should not change Facebook's caption.

**Result:** One campaign can produce different posts for different platforms.

**Status:** Steps 1–4 and 6–8 done. **Step 5 (AI caption per channel) parked** with Phase 2 — see [ai-caption-parked.md](ai-caption-parked.md) Step 9. Manual customise-each-channel tabs, independent drafts/captions keyed by Buffer channel id, V1 seed, avatar + platform badge, caption header, and always-on per-channel publish fan-out are live. Publish sends one Buffer post per selected channel (correct caption/images/timing), continues after per-channel failure, and scopes single-channel save reuse via `imageKey` + channel coverage so one channel cannot reuse another’s operation. Adding/removing a channel seeds or deselects without wiping other drafts; re-adding in the same session restores the prior caption. **Step 8** automated in `tests/buffer/phase-3-workflow.tsx` (select/edit isolation, add LinkedIn, remove/re-add Facebook, multi-account Instagram, queue per caption, partial failure). Generate caption / alternatives rows deferred with parked AI caption. First comment / collaborators / music not sent to Buffer yet.

---

## Phase 4 — Add post previews

**Goal:** Let users see what they are about to publish.

Add a preview for each selected channel.

Users should be able to:

- Switch between channel previews
- See the selected image
- See the channel-specific caption
- Check which account will receive the post
- Return to editing if something is wrong

Do not try to reproduce every detail of Instagram or Facebook. A clean, approximate preview is enough for V1.

**Result:** Users can review their content before sending it to Buffer.

**Status:** Not started

---

## Phase 5 — Add draft saving

**Goal:** Let users prepare content now and publish later.

Currently the push sheet is primarily designed around immediate publishing or scheduling.

Add a **Save as draft** option.

Users should be able to:

- Save the selected image
- Save all captions
- Save selected channels
- Close the sheet
- Return later and continue editing

There should also be a place where users can find their prepared drafts.

**Result:** Preparing content and publishing content become separate activities.

**Status:** Implemented (V1)

**Product rule:** Studio starts the sheet. The sheet prepares the post. A draft remembers the sheet — not the studio.

**UX locked:**
- Explicit **Save as draft** (caption optional; image-only allowed; blank sheet blocked).
- Opening Post to socials and closing with only the Studio handoff does **not** autosave.
- Dirty close → Save draft / Discard / Cancel.
- Drafts are user-global and studio-agnostic; reopen hydrates the same push sheet on the current route.
- Successful Queue/Schedule deletes the active draft.
- Stored separately from `buffer_publish_operations` in `prepare_content_drafts`.

---

## Phase 6 — Connect Prepare Content to Post now / Schedule

**Goal:** Make the workflow continuous.

Once a user has finished preparing their content, they should be able to:

- **Post now** — Buffer `shareNow` (instant publish to each selected channel)
- **Schedule** — Buffer `customScheduled` + `dueAt`
- **Save as draft** — Pakpush only (Phase 5)

Buffer **queue** (`addToQueue`) is not a product action. One prepared `posts[]` structure routes to Post now, Schedule, or draft.

**Result:** Everything prepared in the push sheet can move directly into publishing.

**Status:** Implemented (V1) — prepared `posts[]` publish, `queue`→`now` / `shareNow`, partial-failure retry keeps only failed channels selected, draft reuse unchanged.

---

## Final UI structure (target)

Proposed upgraded push sheet:

```
Prepare your content

Product image
Generated from Studio
Change image · Remove

Caption
Introducing our latest everyday essential. Designed to complement your style.
Generate caption · Regenerate · Alternatives

Channels
Instagram · Connected
Facebook · Connected
Add more channels

Review your posts
Instagram · Preview
Facebook · Preview

Save as draft
Post now / Schedule
```

---

## Recommendation

Complete Phase 1 and Phases 3–6 with manual captions first. Resume Phase 2 from [ai-caption-parked.md](ai-caption-parked.md) afterward. That gives Pakpush a proper content-preparation workflow without blocking on AI caption complexity.
