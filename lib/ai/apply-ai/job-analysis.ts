import "server-only";

import { zodResponseFormat } from "openai/helpers/zod";
import {
  jobAnalysisContentSchema,
  type JobAnalysisContent,
} from "@/schemas/apply-ai/job-analysis.schema";
import {
  APPLY_AI_TEXT_MODEL,
  getApplyAiOpenAIClient,
} from "@/lib/ai/apply-ai/client";
import {
  JOB_ANALYSIS_PROMPT_VERSION,
  buildJobAnalysisSystemPrompt,
  buildJobAnalysisUserPrompt,
} from "@/lib/ai/apply-ai/prompts/job-analysis";
import { AppError, logServerError } from "@/lib/errors";

export type AnalyzeJobDescriptionInput = {
  title: string;
  company: string;
  location: string | null;
  url: string | null;
  description: string;
};

export type JobAnalysisResult = {
  content: JobAnalysisContent;
  model: string;
  promptVersion: string;
};

export async function analyzeJobDescription(
  input: AnalyzeJobDescriptionInput,
): Promise<JobAnalysisResult> {
  const client = getApplyAiOpenAIClient();

  try {
    const completion = await client.chat.completions.parse({
      model: APPLY_AI_TEXT_MODEL,
      temperature: 0,
      messages: [
        { role: "system", content: buildJobAnalysisSystemPrompt() },
        { role: "user", content: buildJobAnalysisUserPrompt(input) },
      ],
      response_format: zodResponseFormat(
        jobAnalysisContentSchema,
        "job_analysis",
      ),
    });

    const message = completion.choices[0]?.message;

    if (message?.refusal) {
      throw AppError.validation(
        "This job description could not be analyzed. Try pasting the posting text directly.",
      );
    }

    if (!message?.parsed) {
      throw AppError.validation(
        "Job analysis returned invalid data. Try again.",
      );
    }

    return {
      content: jobAnalysisContentSchema.parse(message.parsed),
      model: completion.model || APPLY_AI_TEXT_MODEL,
      promptVersion: JOB_ANALYSIS_PROMPT_VERSION,
    };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    logServerError(error, "applyAi.analyzeJobDescription");
    throw new AppError(
      "Unable to analyze the job description. Please try again.",
      "INTERNAL",
      500,
    );
  }
}
