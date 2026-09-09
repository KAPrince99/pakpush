import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { APPLY_AI_COPY } from "@/features/apply-ai/constants";
import { APPLY_SENIORITY_LABELS } from "@/features/apply-ai/labels";
import type { JobAnalysisContent } from "@/schemas/apply-ai/job-analysis.schema";

function AnalysisGroup({
  title,
  items,
}: {
  title: string;
  items: string[];
}) {
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
        {title}
      </h3>
      {items.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          {APPLY_AI_COPY.noneListed}
        </p>
      ) : (
        <ul className="list-disc space-y-1 pl-5 text-sm leading-6 text-zinc-700 dark:text-zinc-300">
          {items.map((item, index) => (
            <li key={`${item}-${index}`}>{item}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function AnalysisChips({
  title,
  items,
}: {
  title: string;
  items: string[];
}) {
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
        {title}
      </h3>
      {items.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          {APPLY_AI_COPY.noneListed}
        </p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {items.map((item, index) => (
            <Badge key={`${item}-${index}`}>{item}</Badge>
          ))}
        </div>
      )}
    </div>
  );
}

export function ApplyAiAnalysisPanel({
  content,
}: {
  content: JobAnalysisContent;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Job analysis</CardTitle>
        <CardDescription>{content.summary}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
              {APPLY_AI_COPY.extractedTitle}
            </p>
            <p className="mt-1 text-sm text-zinc-900 dark:text-zinc-100">
              {content.jobTitle || APPLY_AI_COPY.noneListed}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
              {APPLY_AI_COPY.extractedCompany}
            </p>
            <p className="mt-1 text-sm text-zinc-900 dark:text-zinc-100">
              {content.company || APPLY_AI_COPY.noneListed}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
              {APPLY_AI_COPY.seniority}
            </p>
            <p className="mt-1 text-sm text-zinc-900 dark:text-zinc-100">
              {APPLY_SENIORITY_LABELS[content.seniority]}
            </p>
          </div>
        </div>
        {content.location ? (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {content.location}
          </p>
        ) : null}
        <AnalysisChips
          title={APPLY_AI_COPY.requiredSkills}
          items={content.requiredSkills}
        />
        <AnalysisChips
          title={APPLY_AI_COPY.preferredSkills}
          items={content.preferredSkills}
        />
        <AnalysisChips
          title={APPLY_AI_COPY.technologies}
          items={content.technologies}
        />
        <AnalysisGroup
          title={APPLY_AI_COPY.responsibilities}
          items={content.responsibilities}
        />
        <AnalysisChips title={APPLY_AI_COPY.keywords} items={content.keywords} />
        <AnalysisGroup
          title={APPLY_AI_COPY.qualifications}
          items={content.qualifications}
        />
        <AnalysisGroup
          title={APPLY_AI_COPY.experienceRequirements}
          items={content.experienceRequirements}
        />
      </CardContent>
    </Card>
  );
}
