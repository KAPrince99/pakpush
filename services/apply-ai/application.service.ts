import "server-only";

import { analyzeJobDescription } from "@/lib/ai/apply-ai";
import { AppError, logServerError } from "@/lib/errors";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { jobAnalysisContentSchema } from "@/schemas/apply-ai/job-analysis.schema";
import type { CreateApplyApplicationInput } from "@/schemas/apply-ai/job.schema";
import type { Json } from "@/types/database";
import type {
  ApplyApplicationInsert,
  ApplyApplicationListItem,
  ApplyApplicationRecord,
  ApplyApplicationWorkspace,
  ApplyJobAnalysisInsert,
  ApplyJobAnalysisRecord,
  ApplyJobInsert,
  ApplyJobRecord,
} from "@/types/apply-ai";

const JOB_COLUMNS =
  "id, user_id, title, company, location, url, description, created_at, updated_at";

const APPLICATION_COLUMNS =
  "id, user_id, job_id, status, notes, fit_score, created_at, updated_at";

const ANALYSIS_COLUMNS =
  "id, user_id, application_id, job_id, content, model, prompt_version, created_at, updated_at";

function emptyToNull(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

function toWorkspace(
  application: ApplyApplicationRecord,
  job: ApplyJobRecord,
  analysis: ApplyJobAnalysisRecord | null,
): ApplyApplicationWorkspace {
  const parsedAnalysis = analysis
    ? jobAnalysisContentSchema.safeParse(analysis.content)
    : null;

  return {
    id: application.id,
    status: application.status,
    notes: application.notes,
    createdAt: application.created_at,
    job: {
      id: job.id,
      title: job.title,
      company: job.company,
      location: job.location,
      url: job.url,
      description: job.description,
    },
    analysis:
      analysis && parsedAnalysis?.success
        ? {
            id: analysis.id,
            model: analysis.model,
            promptVersion: analysis.prompt_version,
            createdAt: analysis.created_at,
            content: parsedAnalysis.data,
          }
        : null,
  };
}

async function getJobById(userId: string, jobId: string): Promise<ApplyJobRecord> {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("apply_jobs")
    .select(JOB_COLUMNS)
    .eq("id", jobId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    logServerError(error, "applyApplicationService.getJobById");
    throw new AppError("Unable to load the job.", "INTERNAL", 500);
  }

  if (!data) {
    throw AppError.notFound("Job not found.");
  }

  return data as ApplyJobRecord;
}

async function getAnalysisForApplication(
  userId: string,
  applicationId: string,
): Promise<ApplyJobAnalysisRecord | null> {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("apply_job_analyses")
    .select(ANALYSIS_COLUMNS)
    .eq("user_id", userId)
    .eq("application_id", applicationId)
    .maybeSingle();

  if (error) {
    logServerError(error, "applyApplicationService.getAnalysisForApplication");
    throw new AppError("Unable to load job analysis.", "INTERNAL", 500);
  }

  return (data as ApplyJobAnalysisRecord | null) ?? null;
}

async function deleteApplicationAndJob(
  userId: string,
  applicationId: string,
  jobId: string,
) {
  const supabase = createAdminSupabaseClient();

  const { error: applicationError } = await supabase
    .from("apply_applications")
    .delete()
    .eq("id", applicationId)
    .eq("user_id", userId);

  if (applicationError) {
    logServerError(
      applicationError,
      "applyApplicationService.deleteApplicationAndJob.application",
    );
  }

  const { error: jobError } = await supabase
    .from("apply_jobs")
    .delete()
    .eq("id", jobId)
    .eq("user_id", userId);

  if (jobError) {
    logServerError(jobError, "applyApplicationService.deleteApplicationAndJob.job");
  }
}

export async function listApplyApplicationsForUser(
  userId: string,
): Promise<ApplyApplicationListItem[]> {
  const supabase = createAdminSupabaseClient();

  const { data: applications, error } = await supabase
    .from("apply_applications")
    .select(APPLICATION_COLUMNS)
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    logServerError(error, "applyApplicationService.listApplyApplicationsForUser");
    throw new AppError("Unable to load applications.", "INTERNAL", 500);
  }

  const rows = (applications ?? []) as ApplyApplicationRecord[];

  if (rows.length === 0) {
    return [];
  }

  const jobIds = [...new Set(rows.map((row) => row.job_id))];
  const applicationIds = rows.map((row) => row.id);

  const [jobsResult, analysesResult] = await Promise.all([
    supabase
      .from("apply_jobs")
      .select("id, title, company")
      .eq("user_id", userId)
      .in("id", jobIds),
    supabase
      .from("apply_job_analyses")
      .select("application_id")
      .eq("user_id", userId)
      .in("application_id", applicationIds),
  ]);

  if (jobsResult.error) {
    logServerError(jobsResult.error, "applyApplicationService.list.jobs");
    throw new AppError("Unable to load applications.", "INTERNAL", 500);
  }

  if (analysesResult.error) {
    logServerError(analysesResult.error, "applyApplicationService.list.analyses");
    throw new AppError("Unable to load applications.", "INTERNAL", 500);
  }

  const jobs = new Map(
    (jobsResult.data ?? []).map((job) => [job.id, job] as const),
  );
  const analyzed = new Set(
    (analysesResult.data ?? []).map((row) => row.application_id),
  );

  return rows.flatMap((application) => {
    const job = jobs.get(application.job_id);

    if (!job) {
      return [];
    }

    return [
      {
        id: application.id,
        status: application.status,
        createdAt: application.created_at,
        title: job.title,
        company: job.company,
        hasAnalysis: analyzed.has(application.id),
      },
    ];
  });
}

export async function getApplyApplicationForUser(
  userId: string,
  applicationId: string,
): Promise<ApplyApplicationWorkspace | null> {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("apply_applications")
    .select(APPLICATION_COLUMNS)
    .eq("id", applicationId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    logServerError(error, "applyApplicationService.getApplyApplicationForUser");
    throw new AppError("Unable to load the application.", "INTERNAL", 500);
  }

  if (!data) {
    return null;
  }

  const application = data as ApplyApplicationRecord;
  const [job, analysis] = await Promise.all([
    getJobById(userId, application.job_id),
    getAnalysisForApplication(userId, application.id),
  ]);

  return toWorkspace(application, job, analysis);
}

export async function createApplyApplicationForUser(
  userId: string,
  input: CreateApplyApplicationInput,
): Promise<ApplyApplicationWorkspace> {
  const supabase = createAdminSupabaseClient();
  const timestamp = new Date().toISOString();

  const jobPayload: ApplyJobInsert = {
    user_id: userId,
    title: input.title,
    company: input.company,
    location: emptyToNull(input.location),
    url: emptyToNull(input.url),
    description: input.description,
    updated_at: timestamp,
  };

  const { data: job, error: jobError } = await supabase
    .from("apply_jobs")
    .insert(jobPayload)
    .select(JOB_COLUMNS)
    .single();

  if (jobError || !job) {
    logServerError(jobError, "applyApplicationService.create.job");
    throw new AppError("Unable to save the job.", "INTERNAL", 500);
  }

  const jobRow = job as ApplyJobRecord;
  const applicationPayload: ApplyApplicationInsert = {
    user_id: userId,
    job_id: jobRow.id,
    status: "interested",
    notes: "",
    updated_at: timestamp,
  };

  const { data: application, error: applicationError } = await supabase
    .from("apply_applications")
    .insert(applicationPayload)
    .select(APPLICATION_COLUMNS)
    .single();

  if (applicationError || !application) {
    logServerError(
      applicationError,
      "applyApplicationService.create.application",
    );
    await supabase.from("apply_jobs").delete().eq("id", jobRow.id).eq("user_id", userId);
    throw new AppError("Unable to save the application.", "INTERNAL", 500);
  }

  const applicationRow = application as ApplyApplicationRecord;

  try {
    return await analyzeApplyApplicationForUser(userId, applicationRow.id);
  } catch (error) {
    await deleteApplicationAndJob(userId, applicationRow.id, jobRow.id);
    throw error;
  }
}

export async function analyzeApplyApplicationForUser(
  userId: string,
  applicationId: string,
): Promise<ApplyApplicationWorkspace> {
  const workspace = await getApplyApplicationForUser(userId, applicationId);

  if (!workspace) {
    throw AppError.notFound("Application not found.");
  }

  const result = await analyzeJobDescription({
    title: workspace.job.title,
    company: workspace.job.company,
    location: workspace.job.location,
    url: workspace.job.url,
    description: workspace.job.description,
  });

  const supabase = createAdminSupabaseClient();
  const timestamp = new Date().toISOString();
  const payload: ApplyJobAnalysisInsert = {
    user_id: userId,
    application_id: workspace.id,
    job_id: workspace.job.id,
    content: result.content as Json,
    model: result.model,
    prompt_version: result.promptVersion,
    updated_at: timestamp,
  };

  const { data, error } = await supabase
    .from("apply_job_analyses")
    .upsert(payload, { onConflict: "application_id" })
    .select(ANALYSIS_COLUMNS)
    .single();

  if (error || !data) {
    logServerError(error, "applyApplicationService.analyze.upsert");
    throw new AppError("Unable to save job analysis.", "INTERNAL", 500);
  }

  const application = await getApplyApplicationForUser(userId, applicationId);

  if (!application) {
    throw new AppError("Unable to load the analyzed application.", "INTERNAL", 500);
  }

  return application;
}
