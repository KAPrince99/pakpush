import "server-only";

import { listLibraryGenerationsSchema } from "@/schemas/generations/generation.schema";
import { PROJECT_TOOLS } from "@/schemas/projects/project.schema";
import type { LibraryItem, LibraryItemsPage } from "@/features/library/types";
import { logServerError } from "@/lib/errors";
import {
  listCompletedFlatLayGenerationsForProjectIds,
} from "@/services/flat-lay-generations";
import {
  listCompletedImageReferenceGenerationsForProjectIds,
} from "@/services/image-reference-generations";
import {
  toLibraryFlatLayItem,
  toLibraryImageReferenceItem,
  toLibraryOnModelItem,
  toLibraryVirtualTryOnItem,
} from "@/services/library/library-item-view";
import {
  listCompletedOnModelGenerationsForProjectIds,
} from "@/services/on-model-generations";
import { listProjectsForUser } from "@/services/projects";
import { listCompletedVirtualTryOnGenerationsForProjectIds } from "@/services/virtual-try-on-generations";
import type { FlatLayGeneration } from "@/types/flat-lay-generation";
import type { ImageReferenceGeneration } from "@/types/image-reference-generation";
import type { OnModelGeneration } from "@/types/on-model-generation";
import type { Project } from "@/types/project";
import type { VirtualTryOnGeneration } from "@/types/virtual-try-on-generation";

const PROJECT_BATCH_SIZE = 24;

function projectToolToKind(
  tool: Project["tool"],
): "flat-lay" | "on-model" | "image-reference" | "try-on" {
  if (tool === "flat_lay") {
    return "flat-lay";
  }
  if (tool === "on_model") {
    return "on-model";
  }
  if (tool === "virtual_try_on") {
    return "try-on";
  }
  return "image-reference";
}

function latestByProjectId<T extends { project_id: string | null }>(
  rows: T[],
): Map<string, T> {
  const latest = new Map<string, T>();

  for (const row of rows) {
    if (!row.project_id || latest.has(row.project_id)) {
      continue;
    }
    latest.set(row.project_id, row);
  }

  return latest;
}

function flatLayBatchSize(
  cover: FlatLayGeneration,
  rows: FlatLayGeneration[],
): number {
  if (!cover.batch_id || cover.output_mode !== "separate") {
    return 1;
  }

  return Math.max(
    1,
    rows.filter((row) => row.batch_id === cover.batch_id).length,
  );
}

async function libraryItemsForProjects(
  userId: string,
  projects: Project[],
): Promise<LibraryItem[]> {
  if (projects.length === 0) {
    return [];
  }

  const flatLayIds = projects
    .filter((project) => project.tool === "flat_lay")
    .map((project) => project.id);
  const onModelIds = projects
    .filter((project) => project.tool === "on_model")
    .map((project) => project.id);
  const imageReferenceIds = projects
    .filter((project) => project.tool === "image_reference")
    .map((project) => project.id);
  const virtualTryOnIds = projects
    .filter((project) => project.tool === "virtual_try_on")
    .map((project) => project.id);

  const [flatLayRows, onModelRows, imageReferenceRows, virtualTryOnRows] =
    await Promise.all([
    listCompletedFlatLayGenerationsForProjectIds(userId, flatLayIds).catch(
      (error) => {
        logServerError(error, "listLibraryItemsForUser.flatLay");
        return [] as FlatLayGeneration[];
      },
    ),
    listCompletedOnModelGenerationsForProjectIds(userId, onModelIds).catch(
      (error) => {
        logServerError(error, "listLibraryItemsForUser.onModel");
        return [] as OnModelGeneration[];
      },
    ),
    listCompletedImageReferenceGenerationsForProjectIds(
      userId,
      imageReferenceIds,
    ).catch((error) => {
      logServerError(error, "listLibraryItemsForUser.imageReference");
      return [] as ImageReferenceGeneration[];
    }),
    listCompletedVirtualTryOnGenerationsForProjectIds(
      userId,
      virtualTryOnIds,
    ).catch((error) => {
      logServerError(error, "listLibraryItemsForUser.virtualTryOn");
      return [] as VirtualTryOnGeneration[];
    }),
  ]);

  const latestFlatLay = latestByProjectId(flatLayRows);
  const latestOnModel = latestByProjectId(onModelRows);
  const latestImageReference = latestByProjectId(imageReferenceRows);
  const latestVirtualTryOn = latestByProjectId(virtualTryOnRows);

  const items: LibraryItem[] = [];

  for (const project of projects) {
    const kind = projectToolToKind(project.tool);

    if (kind === "flat-lay") {
      const generation = latestFlatLay.get(project.id);
      if (!generation) {
        continue;
      }
      const item = toLibraryFlatLayItem(
        generation,
        flatLayBatchSize(generation, flatLayRows),
        project.name,
      );
      if (item) {
        items.push(item);
      }
      continue;
    }

    if (kind === "on-model") {
      const generation = latestOnModel.get(project.id);
      if (!generation) {
        continue;
      }
      const item = toLibraryOnModelItem(generation, project.name);
      if (item) {
        items.push(item);
      }
      continue;
    }

    if (kind === "try-on") {
      const generation = latestVirtualTryOn.get(project.id);
      if (!generation) {
        continue;
      }
      const item = toLibraryVirtualTryOnItem(generation, project.name);
      if (item) {
        items.push(item);
      }
      continue;
    }

    const generation = latestImageReference.get(project.id);
    if (!generation) {
      continue;
    }
    const item = toLibraryImageReferenceItem(generation, project.name);
    if (item) {
      items.push(item);
    }
  }

  return items;
}

/**
 * Library grid is projects-first: one card per Flat Lay / On-Model /
 * Image Reference / Virtual Try-On project that has at least one completed
 * generation.
 * Name comes from projects; preview + detail id from the latest generation.
 */
export async function listLibraryItemsForUser(
  userId: string,
  options: {
    limit?: number;
    offset?: number;
    tools?: readonly (typeof PROJECT_TOOLS)[number][];
    search?: string;
  },
): Promise<LibraryItemsPage> {
  const { limit, offset, tools, search } =
    listLibraryGenerationsSchema.parse(options);
  const collected: LibraryItem[] = [];
  let skipped = 0;
  let projectOffset = 0;
  const projectTools = tools?.length ? tools : PROJECT_TOOLS;
  const trimmedSearch = search?.trim() || undefined;

  while (collected.length < limit + 1) {
    const projects = await listProjectsForUser(userId, {
      limit: PROJECT_BATCH_SIZE,
      offset: projectOffset,
      tools: projectTools,
      search: trimmedSearch,
    });

    if (projects.length === 0) {
      break;
    }

    const pageItems = await libraryItemsForProjects(userId, projects);

    for (const item of pageItems) {
      if (skipped < offset) {
        skipped += 1;
        continue;
      }

      collected.push(item);

      if (collected.length >= limit + 1) {
        break;
      }
    }

    projectOffset += projects.length;

    if (projects.length < PROJECT_BATCH_SIZE) {
      break;
    }
  }

  const hasMore = collected.length > limit;

  return {
    items: hasMore ? collected.slice(0, limit) : collected,
    hasMore,
  };
}
