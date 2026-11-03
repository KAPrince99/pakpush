# Flat Lay — Feature end to end

How Flat Lay works for a user, what we decided while building it, what changed from V1 to V2, where it was hard, and what it touches elsewhere in PakStudios.

Manual QA for V2 categories: [flat-lay-v2-qa.md](flat-lay-v2-qa.md). Open follow-ups: [bucket-list.md](bucket-list.md).

---

## What it is

Flat Lay turns a single product photo into a clean, studio-style packshot: white background, product centered, fidelity to the real item (color, shape, logos, hardware), ready to download or post.

It lives at `/flat-lay`, shows up in the Apps catalog as a featured image tool, and reuses the same studio chrome as On-Model and Image Reference (toolbar, session rail, editor, result canvas, Buffer posting).

---

## User journey (end to end)

### 1. Enter the studio

User opens **Apps → Flat Lay** (or goes to `/flat-lay`). Signed-in only. They land in a familiar studio shell: project name, left session rail, center stage, right settings panel.

### 2. Upload one product photo

In Settings they upload a single **Product photo** (JPG / PNG / WebP). That is the only required input today. Preview uses a 4:5 frame so the output ratio is visible before generate.

Generate stays disabled until a product photo is confirmed.

### 3. Generate

User hits Generate. Progress walks through:

1. Getting things ready  
2. Identifying your product  
3. Creating your product photo  
4. Almost there  

While the job is processing (before the result image lands), a small banner can show what we detected, e.g. **Detected · Clothing · linen shirt**.

### 4. Behind the button (what the system does)

1. Create a `flat_lay_generations` row and project (`tool: flat_lay`).  
2. Upload the product image to storage; attach the URL to the row.  
3. Move stage to **detecting**.  
4. Schedule the live pipeline with Next.js `after()` (same lighter path as Image Reference — not On-Model’s Vercel queue).  
5. **Detect** product category / type with vision (GPT-4o-mini structured parse).  
6. Persist detection on the row (category, type, confidence, presentation hint, raw JSON).  
7. Build a **category-aware** flat-lay prompt (fidelity rules + presentation pack + 4:5 studio instructions).  
8. Call OpenAI image edit via `generateFlatLay` at **1024×1280**, quality **`low`**.  
9. Save the output URL; mark completed (or failed with a typed error code).  

The UI polls the generation about every second until it finishes.

### 5. Results

Center canvas shows a 4:5 product still on white. User can:

- **Download** → `pakpush-flat-lay.jpeg`  
- **Post via Buffer** → shared studio toolbar flow; Instagram feed export targets **1080×1350**. Because Flat Lay masters are already ~4:5, export can resize without ivory side bars.  
- **Try again** on failure → re-detect + regenerate (detection metadata is cleared first so a wrong category cannot stick).  
- **New project** → clear session and start again.  

### 6. Library

Completed Flat Lays appear in the Library timeline with other tools. Opening one restores the studio session (product image, result, project name) so the user can view, download, or regenerate without re-uploading from scratch. Delete removes the generation and storage objects like other library kinds.

### 7. Refine (UI only today)

There is a Refine tab (“What should change?”). It stores a local change prompt only — it is **not** wired into create/retry yet. See bucket list.

---

## What a user can do today

| Can do | Notes |
| --- | --- |
| Upload one product photo | Clothing, shoes, bags, jewelry, electronics, cosmetics, homeware, plants, accessories, or “other” |
| Generate a white-studio packshot | Native **4:5** (1024×1280) |
| See detected category while generating | Banner until the result image appears |
| Download the result | Toolbar |
| Post to Buffer / Instagram | Shared studio Buffer sheet; 4:5-friendly feed prep |
| Retry a failed job | Re-runs detection + generation |
| Find / reopen / delete in Library | Merged with other generation kinds |
| Rename the project | Shared project heading |

| Cannot do yet | Why |
| --- | --- |
| Upload top + bottom as one outfit | Schema/store ready; UI is single product |
| Generate front + back in one run | Bucket list |
| Correct a wrong category before generate | Detection is automatic; override is bucket list |
| Apply a refine / change prompt | UI exists; server path not wired |
| Jump here from On-Model / Image Reference “Flat lay” chips | Explicitly out of early scope |

---

## How we built it (decisions)

### Product and naming

- Catalog name **Flat Lay**, route **`/flat-lay`**, project tool **`flat_lay`** (not “flatly”).  
- Goal: e-commerce packshot, not a lifestyle scene and not a person wearing the item.  
- V1 started as garment-oriented (tops). V2 generalized to **any physical product** without inventing a parallel job system.

### Reuse the studio shell

We did not invent a new layout. Flat Lay composes `StudioShell`, `StudioToolbar`, `StudioEditor`, `StudioResultCanvas`, and the same Buffer posting path other image studios use. That kept download, posting, progress chrome, and session patterns consistent.

### Full live path from day one

First slice shipped UI **and** live create/poll/OpenAI — not a mock-only studio. Dummy mode still exists for local/dev (fake detection + dummy image).

### Processing: `after()`, not the On-Model queue

Flat Lay jobs are scheduled with `after(() => processLiveFlatLayGeneration(...))`, like Image Reference. On-Model’s heavier Vercel queue / capacity claim was deliberately skipped for v1 simplicity and cost of ops.

### Quality: always `low` for Flat Lay

`generateFlatLay` hardcodes OpenAI `quality: "low"`, independent of the global generation quality default. That was an explicit product call for this tool (speed/cost vs max fidelity).

### One upload in the UI; richer schema underneath

DB and create schema still allow top/bottom and front/back URLs (checks that back requires front). The UI only exposes one **Product photo**, stored as `top.front` / `top_front_url`. That let V1 ship fast and left room for multi-garment later without a new table.

### V2: detect, then prompt — don’t free-form redesign

Instead of one clothing-only prompt forever, we:

1. Run vision detection into a **controlled category list**.  
2. Pick a hand-written **presentation pack** (how to lay out a shoe vs a plant vs a dress).  
3. Always keep a strong **fidelity** block (don’t change color, logos, hardware; strip people/hangers/props).  
4. Always ask for the same **4:5 white studio** framing.  

Low confidence (&lt; 0.5) falls back to a generic “other” presentation so we don’t invent a wrong clothing pose for an ambiguous object.

### Aspect ratio: native 4:5

Output size is locked to **1024×1280** in the provider and reinforced in the prompt. That aligns packshots with Instagram feed (1080×1350) and avoids letterboxing when posting.

### Extend the same table for V2

Detection did not get a second jobs table. Migration `036` added stage `detecting`, error `detection`, and detection columns on `flat_lay_generations`.

---

## What changed (V1 → V2)

| Area | V1 | V2 (current) |
| --- | --- | --- |
| Product scope | Clothing flat lay (tops-leaning prompt) | Any product via category packs |
| Pipeline | preparing → generating → saving | Adds **detecting** |
| Upload copy | Top / garment framing | Single **Product photo** |
| Prompt | One garment packshot script | Fidelity + category/subtype + 4:5 studio |
| Output | Not locked to feed-friendly 4:5 | Native **1024×1280** |
| UX | Generic progress | “Identifying your product” + detection banner |
| Retry | Re-run job | Clears detection fields, then re-detects |
| DB | `035_flat_lay_generations.sql` | + `036_flat_lay_product_detection.sql` |

---

## Difficulties and how we handled them

**Wrong pose for the wrong product.** A sleeve/collar clothing prompt on shoes or perfume looks broken. Detection + category packs (and bottoms without sleeve language) were the fix.

**Ambiguous uploads.** Confidence floor forces generic presentation instead of a confident wrong category.

**Worn or messy source photos.** Users often upload on-body or cluttered shots. Prompt rules tell the model to keep only the product and strip people, mannequins, hangers, and props.

**Retry sticking on a bad detection.** Retry nulls detection columns so the next run must identify again.

**Upload failures.** Failed upload jobs require uploading the product photo again — no silent retry on an empty asset.

**Save vs generate failure.** If the image saved but the DB completion update failed, retry can complete from the existing output URL without burning another generation.

**Instagram side bars.** Non-4:5 masters get padded for feed. Flat Lay targets native 4:5 so Buffer export can fill-resize cleanly (verified in the V2 QA checklist).

**Fidelity vs “prettier” AI.** Category prompts and QA treat changed color, logos, proportions, or invented props as failures even if the image looks nicer.

**Naming and scope churn early on.** We locked Flat Lay / `/flat-lay`, chose full live stack over mock-only, and parked multi-garment, front+back, and cross-app chips on the bucket list so V1/V2 stayed shippable.

---

## Impact on the rest of the product

Flat Lay is a new studio, but it leans on shared layers — and it extended several of them.

| Layer | Impact |
| --- | --- |
| **Studio shell** | Another full consumer of toolbar, editor, result canvas, progress, session list |
| **Apps catalog + auth routes** | New live featured app; `/flat-lay` protected |
| **Projects** | `project_tool` enum includes `flat_lay` |
| **Image generation provider** | New `generateFlatLay` / `FlatLayRequest` on the shared OpenAI provider |
| **Storage** | Same upload/output helpers as other generations |
| **Library** | New kind `flat-lay` in list, detail, open, and delete flows |
| **Buffer / Instagram export** | Same post sheet; Flat Lay’s 4:5 masters play nicely with feed prep used by all studios |
| **Supabase** | New table + enums; V2 columns on the same jobs |
| **Tests** | Flat Lay store/prompt/detection/library coverage; Buffer ratio behavior benefits from 4:5 outputs |

**What we did not couple yet:** On-Model / Image Reference “next action” chips into Flat Lay; refine change-prompt generation; a shared global “pick one image size for every tool” policy (still on the early backlog).

---

## Architecture map (for engineers)

```
Apps → /flat-lay → FlatLayWorkspace (StudioShell)
  → useFlatLayStudioGenerate
  → createFlatLayGenerationAction
  → upload assets + mark detecting
  → after(processLiveFlatLayGeneration)
       → detectFlatLayProduct (lib/ai/flat-lay)
       → buildFlatLayRequestFromGeneration (features/flat-lay/prompt.ts)
       → provider.generateFlatLay (1024×1280, quality low)
       → save output / mark completed
  → UI polls getFlatLayGenerationQuery
  → Library lists completed rows; useOpenFlatLay restores session
```

Key folders:

- UI: `features/flat-lay/`  
- Hooks: `hooks/flat-lay-generations/`  
- Actions: `actions/flat-lay-generations/`  
- Services: `services/flat-lay-generations/`  
- Detection: `lib/ai/flat-lay/`  
- Migrations: `035_flat_lay_generations.sql`, `036_flat_lay_product_detection.sql`

---

## Current status

**Shipped:** any-product Flat Lay with detection, category prompts, native 4:5, single-upload UI, Library, download, Buffer.

**Still later** (see bucket list): multi-garment / outfit lays, front+back in one run, manual category override, refine wiring and extra studio polish.
