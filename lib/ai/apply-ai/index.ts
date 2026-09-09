import "server-only";

export { analyzeJobDescription } from "@/lib/ai/apply-ai/job-analysis";
export { JOB_ANALYSIS_PROMPT_VERSION } from "@/lib/ai/apply-ai/prompts/job-analysis";
export type {
  AnalyzeJobDescriptionInput,
  JobAnalysisResult,
} from "@/lib/ai/apply-ai/job-analysis";
