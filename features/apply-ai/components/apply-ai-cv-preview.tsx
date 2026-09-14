import { ApplyAiSection } from "@/features/apply-ai/components/apply-ai-section";
import { APPLY_AI_COPY } from "@/features/apply-ai/constants";
import type { ApplyTailoredCv } from "@/schemas/apply-ai/tailored-cv.schema";

function formatMonthYear(value: string) {
  const match = value.trim().match(/^(\d{4})-(\d{2})$/);
  if (!match) {
    return value;
  }

  const date = new Date(Number(match[1]), Number(match[2]) - 1, 1);
  return date.toLocaleString("en-US", { month: "short", year: "numeric" });
}

function formatRange(start: string, end: string, isCurrent?: boolean) {
  const from = start ? formatMonthYear(start) : "";
  const to = isCurrent ? "Present" : end ? formatMonthYear(end) : "";

  if (from && to) {
    return `${from} – ${to}`;
  }

  return from || to;
}

function CvHeading({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
      {children}
    </h3>
  );
}

export function ApplyAiCvPreview({ cv }: { cv: ApplyTailoredCv }) {
  const links = [
    cv.linkedinUrl && { href: cv.linkedinUrl, label: "LinkedIn" },
    cv.githubUrl && { href: cv.githubUrl, label: "GitHub" },
    cv.portfolioUrl && { href: cv.portfolioUrl, label: "Portfolio" },
    cv.websiteUrl && { href: cv.websiteUrl, label: "Website" },
  ].filter((link): link is { href: string; label: string } => Boolean(link));

  const contact = [cv.email, cv.phone, cv.location].filter(Boolean);

  return (
    <ApplyAiSection
      title={APPLY_AI_COPY.cvTitle}
      description={`${APPLY_AI_COPY.cvDescription} ${cv.jobTitle} at ${cv.company}.`}
    >
      <article className="space-y-6 text-sm leading-6 text-zinc-700 dark:text-zinc-300">
        <header className="space-y-1">
          <h2 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            {cv.fullName}
          </h2>
          {cv.headline ? (
            <p className="text-zinc-600 dark:text-zinc-400">{cv.headline}</p>
          ) : null}
          {contact.length > 0 ? (
            <p className="text-zinc-500 dark:text-zinc-400">{contact.join(" · ")}</p>
          ) : null}
          {links.length > 0 ? (
            <p className="flex flex-wrap gap-x-3 gap-y-1">
              {links.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noreferrer"
                  className="text-zinc-900 underline-offset-2 hover:underline dark:text-zinc-100"
                >
                  {link.label}
                </a>
              ))}
            </p>
          ) : null}
        </header>

        {cv.professionalSummary ? (
          <section className="space-y-2">
            <CvHeading>Summary</CvHeading>
            <p className="whitespace-pre-wrap">{cv.professionalSummary}</p>
          </section>
        ) : null}

        {cv.skills.length > 0 ? (
          <section className="space-y-2">
            <CvHeading>Skills</CvHeading>
            <p>{cv.skills.map((skill) => skill.name).join(", ")}</p>
          </section>
        ) : null}

        {cv.experiences.length > 0 ? (
          <section className="space-y-4">
            <CvHeading>Experience</CvHeading>
            {cv.experiences.map((item) => (
              <div key={item.id} className="space-y-1">
                <p className="font-medium text-zinc-900 dark:text-zinc-100">
                  {item.title} · {item.company}
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {[formatRange(item.startDate, item.endDate, item.isCurrent), item.location]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                {item.bullets.length > 0 ? (
                  <ul className="list-disc space-y-1 pl-5">
                    {item.bullets.map((bullet, index) => (
                      <li key={`${item.id}-${index}`}>{bullet}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ))}
          </section>
        ) : null}

        {cv.projects.length > 0 ? (
          <section className="space-y-4">
            <CvHeading>Projects</CvHeading>
            {cv.projects.map((item) => (
              <div key={item.id} className="space-y-1">
                <p className="font-medium text-zinc-900 dark:text-zinc-100">{item.name}</p>
                {item.description ? <p>{item.description}</p> : null}
                {item.technologies.length > 0 ? (
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {item.technologies.join(", ")}
                  </p>
                ) : null}
                {item.bullets.length > 0 ? (
                  <ul className="list-disc space-y-1 pl-5">
                    {item.bullets.map((bullet, index) => (
                      <li key={`${item.id}-${index}`}>{bullet}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ))}
          </section>
        ) : null}

        {cv.education.length > 0 ? (
          <section className="space-y-3">
            <CvHeading>Education</CvHeading>
            {cv.education.map((item) => (
              <div key={item.id}>
                <p className="font-medium text-zinc-900 dark:text-zinc-100">
                  {item.institution}
                </p>
                <p>
                  {[item.degree, item.field].filter(Boolean).join(", ")}
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {formatRange(item.startDate, item.endDate)}
                </p>
              </div>
            ))}
          </section>
        ) : null}

        {cv.certifications.length > 0 ? (
          <section className="space-y-3">
            <CvHeading>Certifications</CvHeading>
            {cv.certifications.map((item) => (
              <div key={item.id}>
                <p className="font-medium text-zinc-900 dark:text-zinc-100">{item.name}</p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {[item.issuer, item.issuedOn ? formatMonthYear(item.issuedOn) : ""]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
            ))}
          </section>
        ) : null}
      </article>
    </ApplyAiSection>
  );
}
