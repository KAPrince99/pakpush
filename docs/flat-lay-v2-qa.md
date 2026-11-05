# Flat Lay V2 — QA checklist

Manual checks after deploy. Prefer real product photos (not screenshots of ads).

## Pipeline sanity (single product)

1. Upload one product photo → Generate once.
2. Progress moves through identifying product → creating photo → almost there.
3. Result is 4:5, white studio background, product fully visible.
4. Download works; Buffer publish works (Instagram should get 1080×1350 without side bars).
5. Failed job → Try again re-detects (category metadata clears, then fills again).
6. Upload failure still requires uploading a product photo again (not a silent retry).

## Multi-product (2–4 photos)

1. Upload 2–4 product photos in one control (no Single/Multiple toggle).
2. Separate vs Combined choice appears only when count ≥ 2; hides again if count drops to 1.
3. **Separate:** N jobs share a batch → N packshot results in studio; each can retry alone.
4. **Combined:** one composition job → one result; both/all products visible and faithful.
5. Changing Separate ↔ Combined does not clear photos.

## Library

1. Separate batch → **one** library card (not N cards); subtitle shows product count · Separate.
2. Combined / single → one card each as before.
3. Open Separate card → studio restores **all** product photos + batch results.
4. Delete from detail or library grid → removes **all** siblings and their storage (card gone).

## Category matrix

For each row: correct detection, suitable presentation, product fidelity (shape/color/logos), full product in frame, clean white background.

| Category | Example | Watch for |
| --- | --- | --- |
| Clothing / tops | Shirt or jacket | Sleeve/collar flat-lay philosophy preserved |
| Clothing / bottoms | Shorts or trousers | No sleeve language; waistband and legs square |
| Clothing / dresses | Dress | Full hem; sleeves only if present |
| Shoes | Sneakers | Sole, laces, pair/single as appropriate |
| Bags | Handbag | Handles, straps, hardware, proportions |
| Jewelry | Necklace | Chain, clasp, tiny marks |
| Electronics | Headphones | Buttons, ports, branding unchanged |
| Cosmetics | Perfume | Bottle, cap, label text unchanged |
| Homeware | Ceramic vase | Shape and texture preserved |
| Plants | Potted plant | Foliage + pot complete; no invented flowers |
| Accessories | Belt / hat | Complete item, natural sellable pose |
| Other / low confidence | Ambiguous object | Generic centered packshot, not a wrong clothing pose |

## Fidelity red flags

Fail the case if the result looks nicer but changes:

- Color, silhouette, or proportions
- Logos, labels, or printed text
- Hardware, ports, straps, or closures
- Invented props, people, hangers, or watermarks
