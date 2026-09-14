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
  formatCvMonthYear,
  formatCvRange,
} from "@/lib/pdf/apply-ai/format";
import type { ApplyTailoredCv } from "@/schemas/apply-ai/tailored-cv.schema";

Font.registerHyphenationCallback((word) => [word]);

const styles = StyleSheet.create({
  page: {
    color: "#111111",
    fontFamily: "Helvetica",
    fontSize: 10,
    lineHeight: 1.35,
    paddingBottom: 40,
    paddingHorizontal: 48,
    paddingTop: 40,
  },
  header: {
    marginBottom: 12,
    textAlign: "center",
  },
  name: {
    fontFamily: "Helvetica-Bold",
    fontSize: 18,
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  headline: {
    fontSize: 11,
    marginTop: 4,
  },
  contact: {
    color: "#333333",
    fontSize: 9,
    marginTop: 6,
  },
  link: {
    color: "#111111",
    textDecoration: "none",
  },
  section: {
    marginTop: 12,
  },
  sectionTitle: {
    borderBottomColor: "#111111",
    borderBottomWidth: 0.8,
    fontFamily: "Helvetica-Bold",
    fontSize: 10,
    letterSpacing: 1.1,
    marginBottom: 6,
    paddingBottom: 2,
    textTransform: "uppercase",
  },
  summary: {
    textAlign: "justify",
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  roleTitle: {
    flexGrow: 1,
    flexShrink: 1,
    fontFamily: "Helvetica-Bold",
  },
  dates: {
    flexShrink: 0,
    fontSize: 9,
  },
  muted: {
    color: "#333333",
    fontSize: 9,
    marginTop: 1,
  },
  item: {
    marginBottom: 8,
  },
  bullets: {
    marginTop: 3,
  },
  bulletRow: {
    flexDirection: "row",
    marginBottom: 2,
    paddingLeft: 2,
  },
  bulletMark: {
    width: 10,
  },
  bulletText: {
    flexGrow: 1,
    flexShrink: 1,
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
  const links = [
    cv.linkedinUrl && { href: cv.linkedinUrl, label: "LinkedIn" },
    cv.githubUrl && { href: cv.githubUrl, label: "GitHub" },
    cv.portfolioUrl && { href: cv.portfolioUrl, label: "Portfolio" },
    cv.websiteUrl && { href: cv.websiteUrl, label: "Website" },
  ].filter((link): link is { href: string; label: string } => Boolean(link));

  return (
    <Document
      author={cv.fullName}
      title={`${cv.fullName} CV`}
      subject={`${cv.jobTitle} at ${cv.company}`}
    >
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.name}>{cv.fullName}</Text>
          {cv.headline ? <Text style={styles.headline}>{cv.headline}</Text> : null}
          {contact.length > 0 ? (
            <Text style={styles.contact}>{contact.join("  ·  ")}</Text>
          ) : null}
          {links.length > 0 ? (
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
          ) : null}
        </View>

        {cv.professionalSummary ? (
          <Section title="Summary">
            <Text style={styles.summary}>{cv.professionalSummary}</Text>
          </Section>
        ) : null}

        {cv.skills.length > 0 ? (
          <Section title="Skills">
            <Text>{cv.skills.map((skill) => skill.name).join("  ·  ")}</Text>
          </Section>
        ) : null}

        {cv.experiences.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Experience</Text>
            {cv.experiences.map((item) => (
              <View key={item.id} style={styles.item}>
                <View style={styles.row}>
                  <Text style={styles.roleTitle}>
                    {item.title}, {item.company}
                  </Text>
                  <Text style={styles.dates}>
                    {formatCvRange(item.startDate, item.endDate, item.isCurrent)}
                  </Text>
                </View>
                {item.location ? <Text style={styles.muted}>{item.location}</Text> : null}
                <Bullets items={item.bullets} />
              </View>
            ))}
          </View>
        ) : null}

        {cv.projects.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Projects</Text>
            {cv.projects.map((item) => (
              <View key={item.id} style={styles.item}>
                <Text style={styles.roleTitle}>{item.name}</Text>
                {item.description ? <Text style={styles.muted}>{item.description}</Text> : null}
                {item.technologies.length > 0 ? (
                  <Text style={styles.muted}>{item.technologies.join(" · ")}</Text>
                ) : null}
                <Bullets items={item.bullets} />
              </View>
            ))}
          </View>
        ) : null}

        {cv.education.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Education</Text>
            {cv.education.map((item) => (
              <View key={item.id} style={styles.item}>
                <View style={styles.row}>
                  <Text style={styles.roleTitle}>
                    {[item.degree, item.field].filter(Boolean).join(", ") || item.institution}
                  </Text>
                  <Text style={styles.dates}>
                    {formatCvRange(item.startDate, item.endDate)}
                  </Text>
                </View>
                <Text style={styles.muted}>{item.institution}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {cv.certifications.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Certifications</Text>
            {cv.certifications.map((item) => (
              <View key={item.id} style={styles.item}>
                <View style={styles.row}>
                  <Text style={styles.roleTitle}>{item.name}</Text>
                  <Text style={styles.dates}>
                    {item.issuedOn ? formatCvMonthYear(item.issuedOn) : ""}
                  </Text>
                </View>
                {item.issuer ? <Text style={styles.muted}>{item.issuer}</Text> : null}
              </View>
            ))}
          </View>
        ) : null}
      </Page>
    </Document>
  );
}
