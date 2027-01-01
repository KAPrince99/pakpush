import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

function readSource(relativePath: string) {
  return readFileSync(path.join(process.cwd(), relativePath), "utf8");
}

function listHookFiles(directory: string): string[] {
  const absolute = path.join(process.cwd(), directory);
  return readdirSync(absolute, { withFileTypes: true }).flatMap((entry) => {
    const relativePath = path.join(directory, entry.name).replaceAll("\\", "/");
    if (entry.isDirectory()) {
      return listHookFiles(relativePath);
    }
    return entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")
      ? [relativePath]
      : [];
  });
}

const queryHookFiles = listHookFiles("hooks").filter((relativePath) => {
  const source = readSource(relativePath);
  return source.includes("useQuery(") || source.includes("useInfiniteQuery(");
});

describe("Event-driven cache", () => {
  it("keeps the app-wide stale time infinite and recovers on return", () => {
    const source = readSource("lib/query/client.ts");

    expect(source).toContain("staleTime: Infinity");
    expect(source).toContain('refetchOnWindowFocus: "always"');
    expect(source).toContain('refetchOnReconnect: "always"');
    expect(source).not.toContain("staleTime: 60 * 1000");
  });

  it.each(queryHookFiles)(
    "keeps %s fresh until an event or a return to the app",
    (relativePath) => {
      const source = readSource(relativePath);

      expect(source).toContain("staleTime: Infinity");
      if (relativePath === "hooks/buffer/use-buffer-channels.ts") {
        expect(source).toContain("refetchOnWindowFocus: false");
        expect(source).toContain("refetchOnReconnect: false");
        return;
      }

      expect(source).toContain('refetchOnWindowFocus: "always"');
      expect(source).toContain('refetchOnReconnect: "always"');
    },
  );

  it("refreshes a conversation after send, continue, look settle, and delete", () => {
    const send = readSource("hooks/apps/use-send-agent-chat.ts");
    const continueChat = readSource("hooks/apps/use-continue-agent-chat.ts");
    const chat = readSource("hooks/apps/use-agent-chat.ts");
    const deleteChat = readSource("hooks/apps/use-delete-agent-conversation.ts");

    expect(send).toContain("agentChatKeys.detail(data.conversationId)");
    expect(send).toContain("agentChatKeys.list()");
    expect(send).toContain("invalidateQueries");
    expect(continueChat).toContain("agentChatKeys.detail(data.conversationId)");
    expect(continueChat).toContain("invalidateQueries");
    expect(continueChat).toContain("agentChatKeys.list()");
    expect(chat).toContain("refreshedJobId.current !== jobId");
    expect(chat).toContain("agentChatKeys.detail(conversationId)");
    expect(chat).toContain("lookJobIdFromConversation");
    expect(chat).toContain("onModelGenerationKeys.detail(jobId)");
    expect(readSource("hooks/apps/use-agent-conversation.ts")).toContain(
      'refetchOnMount: "always"',
    );
    expect(
      readSource("hooks/on-model-generations/use-on-model-generation.ts"),
    ).toContain('refetchOnMount: "always"');
    expect(deleteChat).toContain("removeQueries");
    expect(deleteChat).toContain("agentChatKeys.detail(id)");
    expect(deleteChat).toContain("agentChatKeys.list()");
    expect(deleteChat).toContain("invalidateQueries");
  });

  it("invalidates the catalog list after create, update, and delete", () => {
    for (const relativePath of [
      "hooks/catalog/use-create-catalog-item.ts",
      "hooks/catalog/use-update-catalog-item.ts",
      "hooks/catalog/use-delete-catalog-item.ts",
    ]) {
      const source = readSource(relativePath);

      expect(source).toContain("catalogKeys.list()");
      expect(source).toContain("invalidateQueries");
    }
  });

  it("invalidates usage after generations, chats, captions, and job settle", () => {
    const usageCallers = [
      "hooks/apps/use-send-agent-chat.ts",
      "hooks/apps/use-continue-agent-chat.ts",
      "hooks/buffer/use-buffer-post-sheet.ts",
      "hooks/on-model-generations/use-create-on-model-generation.ts",
      "hooks/on-model-generations/use-retry-on-model-generation.ts",
      "hooks/flat-lay-generations/use-create-flat-lay-generation.ts",
      "hooks/flat-lay-generations/use-retry-flat-lay-generation.ts",
      "hooks/image-reference-generations/use-create-image-reference-generation.ts",
      "hooks/image-reference-generations/use-retry-image-reference-generation.ts",
      "hooks/virtual-try-on-generations/use-create-virtual-try-on-generation.ts",
      "hooks/virtual-try-on-generations/use-retry-virtual-try-on-generation.ts",
      "hooks/generations/use-create-generation.ts",
      "hooks/generations/use-retry-generation.ts",
      "hooks/model-generations/use-create-model-generation.ts",
      "hooks/reference-generations/use-create-reference-generation.ts",
      "hooks/campaign-generations/use-create-campaign-generation.ts",
    ];

    for (const relativePath of usageCallers) {
      expect(readSource(relativePath)).toContain("invalidateUsageSummary");
    }

    const settleCallers = [
      "hooks/apps/use-agent-chat.ts",
      "hooks/on-model-generations/use-on-model-studio-generate.ts",
      "hooks/flat-lay-generations/use-flat-lay-studio-generate.ts",
      "hooks/image-reference-generations/use-image-reference-studio-generate.ts",
      "hooks/virtual-try-on-generations/use-virtual-try-on-studio-generate.ts",
      "hooks/generations/use-studio-generate.ts",
      "hooks/model-generations/use-model-studio-generate.ts",
      "hooks/reference-generations/use-reference-studio-generate.ts",
      "hooks/campaign-generations/use-campaign-studio-generate.ts",
    ];

    for (const relativePath of settleCallers) {
      const source = readSource(relativePath);

      expect(source).toContain("useInvalidateUsageOnSettle");
      expect(source).toContain("useInvalidateLibraryOnSettle");
      expect(source).toMatch(
        /useInvalidateUsageOnSettle\(\s*[\s\S]*?,\s*[\s\S]*?\)/,
      );
      expect(source).toMatch(
        /useInvalidateLibraryOnSettle\(\s*[\s\S]*?,\s*[\s\S]*?\)/,
      );
    }

    expect(readSource("hooks/apps/use-agent-chat.ts")).toContain("jobId");
    expect(
      readSource("hooks/flat-lay-generations/use-flat-lay-studio-generate.ts"),
    ).toContain("activeBatchId ?? activeGenerationId");
    expect(
      readSource("hooks/library/use-invalidate-library-on-settle.ts"),
    ).toContain("shouldRefreshSettledGeneration");
    expect(
      readSource("hooks/usage/use-invalidate-usage-on-settle.ts"),
    ).toContain("shouldRefreshSettledGeneration");
  });

  it("invalidates Library after create, retry, delete, rename, and job settle", () => {
    const libraryCallers = [
      "hooks/library/use-delete-library-items.ts",
      "hooks/projects/use-update-project-name.ts",
      "hooks/generations/use-create-generation.ts",
      "hooks/generations/use-retry-generation.ts",
      "hooks/generations/use-delete-generation.ts",
      "hooks/on-model-generations/use-create-on-model-generation.ts",
      "hooks/on-model-generations/use-retry-on-model-generation.ts",
      "hooks/on-model-generations/use-delete-on-model-generation.ts",
      "hooks/flat-lay-generations/use-create-flat-lay-generation.ts",
      "hooks/flat-lay-generations/use-retry-flat-lay-generation.ts",
      "hooks/flat-lay-generations/use-delete-flat-lay-generation.ts",
      "hooks/image-reference-generations/use-create-image-reference-generation.ts",
      "hooks/image-reference-generations/use-retry-image-reference-generation.ts",
      "hooks/image-reference-generations/use-delete-image-reference-generation.ts",
      "hooks/virtual-try-on-generations/use-create-virtual-try-on-generation.ts",
      "hooks/virtual-try-on-generations/use-retry-virtual-try-on-generation.ts",
      "hooks/virtual-try-on-generations/use-delete-virtual-try-on-generation.ts",
      "hooks/model-generations/use-create-model-generation.ts",
      "hooks/model-generations/use-delete-model-generation.ts",
      "hooks/reference-generations/use-create-reference-generation.ts",
      "hooks/reference-generations/use-delete-reference-generation.ts",
      "hooks/campaign-generations/use-create-campaign-generation.ts",
      "hooks/campaign-generations/use-delete-campaign-generation.ts",
    ];

    for (const relativePath of libraryCallers) {
      expect(readSource(relativePath)).toContain("invalidateLibrary");
    }
  });

  it("refreshes the Flat Lay batch list after retrying one sibling", () => {
    const retry = readSource(
      "hooks/flat-lay-generations/use-retry-flat-lay-generation.ts",
    );

    expect(retry).toContain("generation.batchId");
    expect(retry).toContain("flatLayGenerationKeys.batch(generation.batchId)");
    expect(retry).toContain("invalidateQueries");
  });

  it("invalidates models, brand, tours, and Apply AI after writes", () => {
    expect(readSource("hooks/user-models/use-add-user-model-from-generation.ts")).toContain(
      "userModelKeys.list()",
    );
    expect(readSource("hooks/user-models/use-delete-user-model.ts")).toContain(
      "invalidateQueries",
    );
    expect(readSource("hooks/brand/use-upsert-brand-settings.ts")).toContain(
      "invalidateQueries",
    );
    expect(
      readSource("hooks/studio-onboarding/use-studio-tour-persistence.ts"),
    ).toContain("invalidateQueries");
    expect(readSource("hooks/apply-ai/use-save-apply-profile.ts")).toContain(
      "invalidateQueries",
    );
    expect(
      readSource("hooks/apply-ai/use-download-apply-profile-pdf.ts"),
    ).toContain("invalidateQueries");
    expect(readSource("hooks/apply-ai/use-create-apply-cv.ts")).toContain(
      "invalidateQueries",
    );
    expect(readSource("hooks/apply-ai/use-delete-apply-cv.ts")).toContain(
      "invalidateQueries",
    );
  });

  it("keeps Next.js pages cached until a write, including Library", () => {
    const nextConfig = readSource("next.config.ts");
    const libraryPage = readSource("app/(app)/(shell)/library/page.tsx");
    const libraryItemPage = readSource(
      "app/(app)/(shell)/library/[kind]/[id]/page.tsx",
    );

    expect(nextConfig).toContain("dynamic: 60 * 60 * 24 * 365");
    expect(nextConfig).not.toContain("dynamic: 30");
    expect(libraryPage).toContain(
      "export const unstable_dynamicStaleTime = 31536000",
    );
    expect(libraryItemPage).toContain(
      "export const unstable_dynamicStaleTime = 31536000",
    );
  });

  it("keeps polling in-flight jobs after leaving a studio so Library can refresh", () => {
    const providers = readSource("components/providers/app-providers.tsx");
    const watcher = readSource(
      "hooks/generations/use-active-generation-cache-sync.ts",
    );

    expect(providers).toContain("ActiveGenerationCacheSync");
    expect(watcher).toContain("useInvalidateLibraryOnSettle");
    expect(watcher).toContain("useInvalidateUsageOnSettle");
    expect(watcher).toContain("useSettleCaches(agentJobId");
    expect(watcher).toContain("flatLayBatchId ?? flatLayId");
    expect(watcher).toContain("useOnModelGeneration");
    expect(watcher).toContain("agentJobId");
  });
});
