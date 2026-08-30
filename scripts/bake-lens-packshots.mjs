import { readFileSync, writeFileSync, renameSync } from "node:fs";
import path from "node:path";
import OpenAI, { toFile } from "openai";

const ROOT = process.cwd();

const VARIANTS = [
  {
    color: "clear",
    outFile: "packshot-clear-clean.png",
    sourceFile: "packshot-yellow-clean.png",
    lens: "clear transparent polycarbonate lenses still seated in the frames",
    finish:
      "Start from these yellow lenses and remove only the yellow tint. The lenses MUST stay in the frames as colorless see-through glass — do not leave empty holes. You should see the background through the glass, with a faint glass edge. No mirror, iridium, chrome, or room reflections.",
  },
  {
    color: "gray",
    outFile: "packshot-grey-clean.png",
    lens: "mirrored gray sports iridium lenses",
    finish: "",
  },
  {
    color: "yellow",
    outFile: "packshot-yellow-clean.png",
    lens: "solid tinted yellow polycarbonate lenses",
    finish:
      "Lenses must NOT be mirrored, iridium, chrome, or reflective. No room reflections in the lenses. Translucent yellow tint only, like shooting or night-driving glasses.",
  },
];

function loadEnvFile(filePath) {
  const raw = readFileSync(filePath);
  const text =
    raw[0] === 0xff && raw[1] === 0xfe
      ? raw.toString("utf16le")
      : raw.toString("utf8").replace(/^\uFEFF/, "");

  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const eq = trimmed.indexOf("=");
    if (eq === -1) {
      continue;
    }

    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

function buildPrompt(variant) {
  return [
    "Edit this product packshot.",
    "Keep the EXACT same black frame — silhouette, rim thickness, bridge,",
    "wrap, temples, hinges, pose, camera angle, crop, background, lighting,",
    "and shadow. Do not redesign, restyle, or invent a different frame.",
    "Do not change the frame color.",
    `Change ONLY the lenses to ${variant.lens}.`,
    variant.finish,
    "The frame-to-lens boundary must stay identical so the black rim stays",
    "clearly visible. Everything except lens color and lens finish must stay",
    "identical to the input.",
  ]
    .filter(Boolean)
    .join(" ");
}

async function main() {
  loadEnvFile(path.join(ROOT, ".env"));

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is missing.");
  }

  const model = process.env.GENERATION_MODEL || "gpt-image-2";
  const client = new OpenAI({ apiKey, timeout: 10 * 60 * 1000, maxRetries: 0 });

  const requested = process.argv.slice(2);
  const variants =
    requested.length > 0
      ? VARIANTS.filter((variant) => requested.includes(variant.color))
      : VARIANTS;

  if (variants.length === 0) {
    throw new Error(`Unknown color(s): ${requested.join(", ")}`);
  }

  for (const variant of variants) {
    console.log(`Baking ${variant.color} lenses...`);

    const sourcePath = path.join(
      ROOT,
      "public/product",
      variant.sourceFile ?? "packshot-orange-clean.png",
    );
    const sourceName = variant.sourceFile ?? "packshot-orange-clean.png";
    const image = await toFile(readFileSync(sourcePath), sourceName, {
      type: "image/png",
    });

    const response = await client.images.edit({
      model,
      image,
      prompt: buildPrompt(variant),
      size: "1536x1024",
      quality: "high",
      output_format: "png",
      n: 1,
    });

    const base64 = response.data?.[0]?.b64_json;
    if (!base64) {
      throw new Error(`No image returned for ${variant.color}.`);
    }

    const dest = path.join(ROOT, "public/product", variant.outFile);
    const temp = `${dest}.tmp`;
    writeFileSync(temp, Buffer.from(base64, "base64"));
    renameSync(temp, dest);
    console.log(`Wrote ${variant.outFile}`);
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
