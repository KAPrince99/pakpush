import "server-only";

import { createElement } from "react";
import { renderToBuffer } from "@react-pdf/renderer";
import { AppError, logServerError } from "@/lib/errors";
import {
  ApplyAiCoverLetterDocument,
  type ApplyCoverLetter,
} from "@/lib/pdf/apply-ai/cover-letter-document";
import { applyCoverLetterFileName } from "@/lib/pdf/apply-ai/format";
import type { ApplyCvPdfResult } from "@/schemas/apply-ai/tailored-cv.schema";

export async function renderApplyCoverLetterPdf(
  letter: ApplyCoverLetter,
): Promise<ApplyCvPdfResult> {
  try {
    const buffer = await renderToBuffer(
      createElement(ApplyAiCoverLetterDocument, { letter }),
    );

    return {
      fileName: applyCoverLetterFileName(letter),
      pdfBase64: buffer.toString("base64"),
      jobTitle: `Cover Letter · ${letter.jobTitle}`,
      company: letter.company,
    };
  } catch (error) {
    logServerError(error, "renderApplyCoverLetterPdf");
    throw new AppError(
      "Unable to create the cover letter PDF. Try again.",
      "INTERNAL",
      500,
    );
  }
}
