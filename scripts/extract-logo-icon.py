"""Extract only the pakpush knot mark and recolor to brand blue."""

from __future__ import annotations

from pathlib import Path

from PIL import Image

SRC = Path(
    r"C:\Users\BLUEWAVE COMP\.cursor\projects\c-Users-BLUEWAVE-COMP-projects-pakstudios\assets\pakpush_logo-4c555837-ab13-43bc-a562-ec12ce040d15.png"
)
OUT_DIR = Path(r"C:\Users\BLUEWAVE COMP\projects\pakstudios\public")
APP_DIR = Path(r"C:\Users\BLUEWAVE COMP\projects\pakstudios\app")

BRAND = (0x16, 0x78, 0xB8)  # #1678b8
# Source chocolate ink
INK = (92, 61, 46)


def is_strict_ink(r: int, g: int, b: int, a: int) -> bool:
    if a < 200:
        return False
    return 40 <= r <= 110 and 25 <= g <= 75 and 15 <= b <= 60


def coverage_from_bg(r: int, g: int, b: int, br: int, bg: int, bb: int) -> int:
    """Anti-aliased coverage of ink vs warm background."""
    # Project toward ink color vs background using darkness + chroma toward brown
    dist_bg = abs(r - br) + abs(g - bg) + abs(b - bb)
    if dist_bg < 12:
        return 0
    # How close to ink relative to background
    ink_dist = abs(r - INK[0]) + abs(g - INK[1]) + abs(b - INK[2])
    # Prefer pixels nearer ink than background
    score = dist_bg - ink_dist + 40
    return max(0, min(255, int(score * 1.55)))


def main() -> None:
    im = Image.open(SRC).convert("RGBA")
    w, h = im.size
    px = im.load()
    assert px is not None

    strict: list[tuple[int, int]] = []
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if is_strict_ink(r, g, b, a):
                strict.append((x, y))

    frame_l = min(p[0] for p in strict)
    frame_r = max(p[0] for p in strict)
    frame_t = min(p[1] for p in strict)
    frame_b = max(p[1] for p in strict)
    print("frame", frame_l, frame_t, frame_r, frame_b)

    # Border stroke thickness from top dense rows
    border = 8
    inner_l = frame_l + border + 4
    inner_r = frame_r - border - 4
    inner_t = frame_t + border + 4
    inner_b = frame_b - border - 4

    row_counts = [0] * h
    for x, y in strict:
        if inner_l <= x <= inner_r and inner_t <= y <= inner_b:
            row_counts[y] += 1

    bands: list[tuple[int, int]] = []
    y = inner_t
    while y <= inner_b:
        if row_counts[y] < 6:
            y += 1
            continue
        start = y
        while y <= inner_b and row_counts[y] >= 6:
            y += 1
        bands.append((start, y - 1))
    print("inner bands", [(a, b, b - a + 1, max(row_counts[a : b + 1])) for a, b in bands])

    # Icon is the tallest band; wordmark is shorter beneath it
    icon_top, icon_bottom = max(bands, key=lambda b: b[1] - b[0])
    print("icon band", icon_top, icon_bottom)

    col_counts = [0] * w
    for x, y in strict:
        if icon_top <= y <= icon_bottom and inner_l <= x <= inner_r:
            col_counts[x] += 1
    xs = [x for x in range(inner_l, inner_r + 1) if col_counts[x] >= 3]
    icon_left, icon_right = min(xs), max(xs)
    print("icon box", icon_left, icon_top, icon_right, icon_bottom)

    # Local background from area just outside icon (inside frame)
    bg_samples = [
        px[icon_left - 10, icon_top - 10],
        px[icon_right + 10, icon_top - 10],
        px[(icon_left + icon_right) // 2, icon_top - 8],
    ]
    br = sum(c[0] for c in bg_samples) // 3
    bg = sum(c[1] for c in bg_samples) // 3
    bb = sum(c[2] for c in bg_samples) // 3
    print("local bg", br, bg, bb)

    pad = 4
    left = max(0, icon_left - pad)
    top = max(0, icon_top - pad)
    right = min(w - 1, icon_right + pad)
    bottom = min(h - 1, icon_bottom + pad)

    cw, ch = right - left + 1, bottom - top + 1
    out = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    opx = out.load()
    assert opx is not None

    for y in range(ch):
        for x in range(cw):
            r, g, b, a = px[left + x, top + y]
            cov = coverage_from_bg(r, g, b, br, bg, bb)
            if cov < 12:
                continue
            opx[x, y] = (*BRAND, cov)

    bbox = out.getbbox()
    if bbox is None:
        raise SystemExit("empty icon")
    out = out.crop(bbox)

    pad2 = 4
    canvas = Image.new(
        "RGBA",
        (out.width + pad2 * 2, out.height + pad2 * 2),
        (0, 0, 0, 0),
    )
    canvas.paste(out, (pad2, pad2), out)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    APP_DIR.mkdir(parents=True, exist_ok=True)

    mark_path = OUT_DIR / "pakpush-mark.png"
    canvas.save(mark_path, optimize=True)
    print("wrote", mark_path, canvas.size)

    def make_square(src: Image.Image, size: int, fill: float = 0.92) -> Image.Image:
        canvas_sq = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        target = int(size * fill)
        ratio = min(target / src.width, target / src.height)
        w = max(1, int(src.width * ratio))
        h = max(1, int(src.height * ratio))
        resized = src.resize((w, h), Image.Resampling.LANCZOS)
        canvas_sq.paste(resized, ((size - w) // 2, (size - h) // 2), resized)
        return canvas_sq

    tight = canvas.crop(canvas.getbbox() or (0, 0, canvas.width, canvas.height))
    icon_512 = make_square(tight, 512, fill=0.90)
    icon_512.save(APP_DIR / "icon.png", optimize=True)
    icon_512.save(OUT_DIR / "pakpush-icon.png", optimize=True)
    make_square(tight, 128, fill=0.92).save(
        OUT_DIR / "pakpush-mark-128.png", optimize=True
    )
    print("wrote icon assets")

    img16 = make_square(tight, 16)
    img32 = make_square(tight, 32)
    img32.save(
        APP_DIR / "favicon.ico",
        format="ICO",
        sizes=[(16, 16), (32, 32)],
        append_images=[img16],
    )
    print("wrote favicon")


if __name__ == "__main__":
    main()
