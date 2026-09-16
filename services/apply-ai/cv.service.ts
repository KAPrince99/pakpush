import "server-only";

import { AppError, logServerError } from "@/lib/errors";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { ApplyCvPdfResult } from "@/schemas/apply-ai/tailored-cv.schema";
import type {
  ApplyCvDetail,
  ApplyCvInsert,
  ApplyCvListItem,
  ApplyCvRecord,
} from "@/types/apply-ai";

const LIST_COLUMNS = "id, job_title, company, file_name, created_at";
const DETAIL_COLUMNS = `${LIST_COLUMNS}, pdf_base64`;

function toListItem(row: Pick<ApplyCvRecord, "id" | "job_title" | "company" | "file_name" | "created_at">): ApplyCvListItem {
  return {
    id: row.id,
    jobTitle: row.job_title,
    company: row.company,
    fileName: row.file_name,
    createdAt: row.created_at,
  };
}

export async function listApplyCvsForUser(userId: string): Promise<ApplyCvListItem[]> {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("apply_cvs")
    .select(LIST_COLUMNS)
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    logServerError(error, "applyCvService.listApplyCvsForUser");
    throw new AppError("Unable to load your CVs.", "INTERNAL", 500);
  }

  return (data ?? []).map(toListItem);
}

export async function getApplyCvForUser(
  userId: string,
  cvId: string,
): Promise<ApplyCvDetail | null> {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("apply_cvs")
    .select(DETAIL_COLUMNS)
    .eq("user_id", userId)
    .eq("id", cvId)
    .maybeSingle();

  if (error) {
    logServerError(error, "applyCvService.getApplyCvForUser");
    throw new AppError("Unable to load that CV.", "INTERNAL", 500);
  }

  if (!data) {
    return null;
  }

  const row = data as ApplyCvRecord;

  return {
    ...toListItem(row),
    pdfBase64: row.pdf_base64,
  };
}

export async function saveApplyCvForUser(
  userId: string,
  file: ApplyCvPdfResult,
): Promise<ApplyCvPdfResult> {
  const supabase = createAdminSupabaseClient();
  const payload: ApplyCvInsert = {
    user_id: userId,
    job_title: file.jobTitle,
    company: file.company,
    file_name: file.fileName,
    pdf_base64: file.pdfBase64,
  };

  const { data, error } = await supabase
    .from("apply_cvs")
    .insert(payload)
    .select(DETAIL_COLUMNS)
    .single();

  if (error || !data) {
    logServerError(error, "applyCvService.saveApplyCvForUser");
    throw new AppError("Unable to save your CV.", "INTERNAL", 500);
  }

  const row = data as ApplyCvRecord;

  return {
    id: row.id,
    fileName: row.file_name,
    pdfBase64: row.pdf_base64,
    jobTitle: row.job_title,
    company: row.company,
  };
}

export async function deleteApplyCvForUser(
  userId: string,
  cvId: string,
): Promise<void> {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("apply_cvs")
    .delete()
    .eq("user_id", userId)
    .eq("id", cvId)
    .select("id")
    .maybeSingle();

  if (error) {
    logServerError(error, "applyCvService.deleteApplyCvForUser");
    throw new AppError("Unable to delete that CV.", "INTERNAL", 500);
  }

  if (!data) {
    throw AppError.notFound("That CV is not in your list.");
  }
}
