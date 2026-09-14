import "server-only";

import { extractText } from "unpdf";
import { AppError } from "@/lib/errors";

const MIN_RESUME_CHARS = 40;
const MAX_RESUME_CHARS = 40_000;

export function isPdfHeader(bytes: Uint8Array) {
  return (
    bytes.length >= 5 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  );
}

export async function extractResumePdfText(bytes: Uint8Array): Promise<string> {
  let text: string;

  try {
    const result = await extractText(bytes, { mergePages: true });
    text = result.text;
  } catch {
    throw AppError.validation("That file doesn't look like a readable PDF.");
  }

  const cleaned = text
    .replace(/\u0000/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (cleaned.length < MIN_RESUME_CHARS) {
    throw AppError.validation(
      "We couldn't read text from that PDF. Try a text-based resume, not a scanned image.",
    );
  }

  return cleaned.slice(0, MAX_RESUME_CHARS);
}
