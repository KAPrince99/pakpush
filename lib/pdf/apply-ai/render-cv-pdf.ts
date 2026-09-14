import "server-only";

import { createElement } from "react";
import { renderToBuffer } from "@react-pdf/renderer";
import { AppError, logServerError } from "@/lib/errors";
import { ApplyAiCvDocument } from "@/lib/pdf/apply-ai/cv-document";
import { applyCvFileName } from "@/lib/pdf/apply-ai/format";
import type {
  ApplyCvPdfResult,
  ApplyTailoredCv,
} from "@/schemas/apply-ai/tailored-cv.schema";

export async function renderApplyCvPdf(
  cv: ApplyTailoredCv,
): Promise<ApplyCvPdfResult> {
  try {
    const buffer = await renderToBuffer(createElement(ApplyAiCvDocument, { cv }));

    return {
      fileName: applyCvFileName(cv),
      pdfBase64: buffer.toString("base64"),
      jobTitle: cv.jobTitle,
      company: cv.company,
    };
  } catch (error) {
    logServerError(error, "renderApplyCvPdf");
    throw new AppError("Unable to create the CV PDF. Try again.", "INTERNAL", 500);
  }
}
