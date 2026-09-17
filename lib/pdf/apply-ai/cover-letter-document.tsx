import { Document, Font, Link, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { formatCvLinkLabel } from "@/lib/pdf/apply-ai/format";

Font.registerHyphenationCallback((word) => [word]);

const styles = StyleSheet.create({
  page: {
    color: "#111111",
    fontFamily: "Helvetica",
    fontSize: 11,
    lineHeight: 1.45,
    paddingBottom: 48,
    paddingHorizontal: 54,
    paddingTop: 40,
  },
  header: {
    alignItems: "center",
    marginBottom: 18,
  },
  headerRow: {
    marginBottom: 4,
    width: "100%",
  },
  name: {
    fontFamily: "Helvetica-Bold",
    fontSize: 16,
    letterSpacing: 0.5,
    lineHeight: 1.12,
    textAlign: "center",
    textTransform: "uppercase",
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
  date: {
    marginBottom: 14,
  },
  greeting: {
    marginBottom: 12,
  },
  paragraph: {
    marginBottom: 10,
    textAlign: "justify",
  },
  closing: {
    marginTop: 6,
    marginBottom: 12,
  },
  signOff: {
    fontFamily: "Helvetica-Bold",
  },
});

export type ApplyCoverLetter = {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  linkedinUrl: string;
  githubUrl: string;
  portfolioUrl: string;
  websiteUrl: string;
  jobTitle: string;
  company: string;
  date: string;
  greeting: string;
  paragraphs: string[];
  closing: string;
  signOffName: string;
};

export function ApplyAiCoverLetterDocument({
  letter,
}: {
  letter: ApplyCoverLetter;
}) {
  const contact = [letter.email, letter.phone, letter.location].filter(Boolean);
  const links = [
    letter.linkedinUrl,
    letter.githubUrl,
    letter.portfolioUrl,
    letter.websiteUrl,
  ]
    .filter((href): href is string => Boolean(href))
    .map((href) => ({ href, label: formatCvLinkLabel(href) }));

  return (
    <Document
      author={letter.fullName}
      title={`${letter.fullName} Cover Letter`}
      subject={`Cover letter for ${letter.jobTitle} at ${letter.company}`}
    >
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <Text style={styles.name}>{letter.fullName}</Text>
          </View>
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

        {letter.date ? <Text style={styles.date}>{letter.date}</Text> : null}
        <Text style={styles.greeting}>{letter.greeting}</Text>
        {letter.paragraphs.map((paragraph) => (
          <Text key={paragraph.slice(0, 48)} style={styles.paragraph}>
            {paragraph}
          </Text>
        ))}
        <Text style={styles.closing}>{letter.closing}</Text>
        <Text style={styles.signOff}>{letter.signOffName}</Text>
      </Page>
    </Document>
  );
}
