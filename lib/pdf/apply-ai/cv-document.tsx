import {
  Document,
  Font,
  Link,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import {
  formatCvLinkLabel,
  formatCvMonthYear,
  formatCvRange,
  formatCvYearRange,
  groupCvSkills,
} from "@/lib/pdf/apply-ai/format";
import type { ApplyTailoredCv } from "@/schemas/apply-ai/tailored-cv.schema";

Font.registerHyphenationCallback((word) => [word]);

const bodyFont = "Helvetica";
const boldFont = "Helvetica-Bold";

const styles = StyleSheet.create({
  page: {
    color: "#111111",
    fontFamily: bodyFont,
    fontSize: 10,
    lineHeight: 1.25,
    paddingBottom: 24,
    paddingHorizontal: 36,
    paddingTop: 24,
  },
  header: {
    alignItems: "center",
    marginBottom: 4,
  },
  headerRow: {
    marginBottom: 4,
    width: "100%",
  },
  name: {
    fontFamily: boldFont,
    fontSize: 16,
    letterSpacing: 0.5,
    lineHeight: 1.12,
    textAlign: "center",
    textTransform: "uppercase",
  },
  headline: {
    fontSize: 10.5,
    lineHeight: 1.2,
    textAlign: "center",
  },
  contact: {
    color: "#333333",
    fontSize: 9,
    lineHeight: 1.25,
    textAlign: "center",
  },
  link: {
    color: "#111111",
    textDecoration: "none",
  },
  section: {
    marginTop: 8,
  },
  sectionTitle: {
    borderBottomColor: "#111111",
    borderBottomWidth: 0.7,
    fontFamily: boldFont,
    fontSize: 9.5,
    letterSpacing: 0.8,
    marginBottom: 3,
    paddingBottom: 1,
    textTransform: "uppercase",
  },
  summary: {},
  row: {
    alignItems: "flex-start",
    flexDirection: "row",
  },
  titleWrap: {
    flexGrow: 1,
    flexShrink: 1,
    paddingRight: 12,
  },
  roleTitle: {
    fontFamily: boldFont,
    fontSize: 10,
  },
  dateWrap: {
    flexGrow: 0,
    flexShrink: 0,
    width: 108,
  },
  dates: {
    color: "#333333",
    fontSize: 9,
    textAlign: "right",
  },
  muted: {
    color: "#333333",
    fontSize: 9,
    marginTop: 1,
  },
  item: {
    marginBottom: 5,
  },
  bullets: {
    marginTop: 1,
  },
  bulletRow: {
    flexDirection: "row",
    marginBottom: 1.5,
    paddingLeft: 2,
  },
  bulletMark: {
    width: 9,
  },
  bulletText: {
    flexGrow: 1,
    flexShrink: 1,
  },
  skillRow: {
    marginBottom: 1.5,
  },
  skillCategory: {
    fontFamily: boldFont,
    fontSize: 9,
  },
  skillNames: {
    fontSize: 9,
  },
});

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function HeadingRow({ title, dates }: { title: string; dates: string }) {
  return (
    <View style={styles.row}>
      <View style={styles.titleWrap}>
        <Text style={styles.roleTitle}>{title}</Text>
      </View>
      {dates ? (
        <View style={styles.dateWrap}>
          <Text style={styles.dates} wrap={false}>
            {dates}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

function Bullets({ items }: { items: string[] }) {
  const bullets = items.filter((item) => item.trim().length > 0);

  if (bullets.length === 0) {
    return null;
  }

  return (
    <View style={styles.bullets}>
      {bullets.map((item, index) => (
        <View key={`${item}-${index}`} style={styles.bulletRow}>
          <Text style={styles.bulletMark}>•</Text>
          <Text style={styles.bulletText}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

export function ApplyAiCvDocument({ cv }: { cv: ApplyTailoredCv }) {
  const contact = [cv.email, cv.phone, cv.location].filter(Boolean);
  const links = [cv.linkedinUrl, cv.githubUrl, cv.portfolioUrl, cv.websiteUrl]
    .filter((href): href is string => Boolean(href))
    .map((href) => ({ href, label: formatCvLinkLabel(href) }));
  const skillGroups = groupCvSkills(cv.skills);

  return (
    <Document
      author={cv.fullName}
      title={`${cv.fullName} CV`}
      subject={
        cv.jobTitle && cv.company
          ? `${cv.jobTitle} at ${cv.company}`
          : `${cv.fullName} CV`
      }
    >
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <Text style={styles.name}>{cv.fullName}</Text>
          </View>
          {cv.headline ? (
            <View style={styles.headerRow}>
              <Text style={styles.headline}>{cv.headline}</Text>
            </View>
          ) : null}
          {contact.length > 0 ? (
            <View style={styles.headerRow}>
              <Text style={styles.contact}>{contact.join("  ·  ")}</Text>
            </View>
          ) : null}
          {links.length > 0 ? (
            <View style={styles.headerRow}>
              <Text style={styles.contact}>
                {links.map((link, index) => (
                  <Text key={link.href}>
                    {index > 0 ? "  ·  " : ""}
                    <Link src={link.href} style={styles.link}>
                      {link.label}
                    </Link>
                  </Text>
                ))}
              </Text>
            </View>
          ) : null}
        </View>

        {cv.professionalSummary ? (
          <Section title="Summary">
            <Text style={styles.summary}>{cv.professionalSummary}</Text>
          </Section>
        ) : null}

        {skillGroups.length > 0 ? (
          <Section title="Skills">
            {skillGroups.map((group) => (
              <Text key={group.category} style={styles.skillRow}>
                <Text style={styles.skillCategory}>{group.label}: </Text>
                <Text style={styles.skillNames}>{group.names.join(" · ")}</Text>
              </Text>
            ))}
          </Section>
        ) : null}

        {cv.experiences.length > 0 ? (
          <Section title="Experience">
            {cv.experiences.map((item) => (
              <View key={item.id} style={styles.item}>
                <HeadingRow
                  title={[item.title, item.company].filter(Boolean).join(", ")}
                  dates={formatCvRange(
                    item.startDate,
                    item.endDate,
                    item.isCurrent,
                  )}
                />
                {item.location ? (
                  <Text style={styles.muted}>{item.location}</Text>
                ) : null}
                <Bullets items={item.bullets} />
              </View>
            ))}
          </Section>
        ) : null}

        {cv.projects.length > 0 ? (
          <Section title="Projects">
            {cv.projects.map((item) => (
              <View key={item.id} style={styles.item}>
                <HeadingRow title={item.name} dates="" />
                {item.description ? (
                  <Text style={styles.muted}>{item.description}</Text>
                ) : null}
                <Bullets items={item.bullets} />
              </View>
            ))}
          </Section>
        ) : null}

        {cv.education.length > 0 ? (
          <Section title="Education">
            {cv.education.map((item) => {
              const degree = [item.degree, item.field].filter(Boolean).join(", ");

              return (
                <View key={item.id} style={styles.item}>
                  <HeadingRow
                    title={degree || item.institution}
                    dates={formatCvYearRange(item.startDate, item.endDate)}
                  />
                  {degree && item.institution ? (
                    <Text style={styles.muted}>{item.institution}</Text>
                  ) : null}
                </View>
              );
            })}
          </Section>
        ) : null}

        {cv.certifications.length > 0 ? (
          <Section title="Certifications">
            {cv.certifications.map((item) => (
              <View key={item.id} style={styles.item}>
                <HeadingRow
                  title={item.name}
                  dates={item.issuedOn ? formatCvMonthYear(item.issuedOn) : ""}
                />
                {item.issuer ? (
                  <Text style={styles.muted}>{item.issuer}</Text>
                ) : null}
              </View>
            ))}
          </Section>
        ) : null}

        {cv.additional && cv.additional.length > 0 ? (
          <Section title="Additional">
            <Bullets items={cv.additional} />
          </Section>
        ) : null}
      </Page>
    </Document>
  );
}
