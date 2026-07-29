"use client";

import {
  Document,
  Font,
  Image,
  Link,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import { SITE_HOST, storyUrl } from "@/lib/site";
import { formatNumber, languageColor, padIndex } from "@/lib/utils";
import type {
  GeneratedStory,
  ProcessedGitHubData,
  TechCategory,
} from "@/types";

/* ============================================================ *
 * Fonts — static .woff files from @fontsource via jsDelivr.
 * (.woff is reliably decoded by @react-pdf's fontkit.)
 * ============================================================ */

const FS = "https://cdn.jsdelivr.net/npm/@fontsource";

Font.register({
  family: "Instrument Serif",
  fonts: [
    {
      src: `${FS}/instrument-serif/files/instrument-serif-latin-400-normal.woff`,
      fontWeight: 400,
      fontStyle: "normal",
    },
    {
      src: `${FS}/instrument-serif/files/instrument-serif-latin-400-italic.woff`,
      fontWeight: 400,
      fontStyle: "italic",
    },
  ],
});

Font.register({
  family: "Geist",
  fonts: [
    {
      src: `${FS}/geist-sans/files/geist-sans-latin-400-normal.woff`,
      fontWeight: 400,
    },
    {
      src: `${FS}/geist-sans/files/geist-sans-latin-600-normal.woff`,
      fontWeight: 600,
    },
  ],
});

Font.register({
  family: "JetBrains Mono",
  fonts: [
    {
      src: `${FS}/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff`,
      fontWeight: 400,
    },
  ],
});

// Disable hyphenation — cleaner editorial line breaks.
Font.registerHyphenationCallback((word) => [word]);

/* ============================================================ *
 * Theme
 * ============================================================ */

const C = {
  bg: "#0a0a0a",
  bg2: "#111111",
  text: "#f4efe6",
  amber: "#f5b544",
  border: "rgba(244,239,230,0.08)",
  muted: "#8a8278",
};

/** languageColor() can return a CSS variable; PDFs need a static hex. */
function pdfLanguageColor(language: string | null): string {
  const color = languageColor(language);
  return color.includes("var(") ? C.muted : color;
}

function truncate(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max).trimEnd()}…` : value;
}

/* ============================================================ *
 * Styles
 * ============================================================ */

const s = StyleSheet.create({
  page: {
    backgroundColor: C.bg,
    color: C.text,
    paddingTop: 56,
    paddingBottom: 56,
    paddingHorizontal: 56,
    fontFamily: "Geist",
    fontSize: 11,
  },

  /* Header */
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    paddingBottom: 12,
  },
  wordGit: { fontFamily: "Geist", fontWeight: 600, fontSize: 18, color: C.text },
  wordStory: {
    fontFamily: "Instrument Serif",
    fontStyle: "italic",
    fontSize: 21,
    color: C.amber,
  },
  headerMeta: {
    fontFamily: "JetBrains Mono",
    fontSize: 7.5,
    letterSpacing: 2.5,
    color: C.muted,
  },

  /* Hero */
  hero: { flexDirection: "row", alignItems: "flex-start", gap: 20, marginTop: 28 },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 1.5,
    borderColor: C.amber,
    borderStyle: "solid",
    objectFit: "cover",
  },
  heroInfo: { flex: 1 },
  name: { fontFamily: "Instrument Serif", fontSize: 48, lineHeight: 1 },
  username: {
    fontFamily: "JetBrains Mono",
    fontSize: 11,
    color: C.amber,
    marginTop: 6,
  },
  headline: {
    fontFamily: "Instrument Serif",
    fontStyle: "italic",
    fontSize: 16,
    opacity: 0.85,
    marginTop: 10,
  },
  chip: {
    alignSelf: "flex-start",
    marginTop: 10,
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 3,
    backgroundColor: "rgba(245,181,68,0.08)",
    borderWidth: 1,
    borderColor: "rgba(245,181,68,0.35)",
  },
  chipText: {
    fontFamily: "JetBrains Mono",
    fontSize: 9,
    color: C.amber,
    letterSpacing: 1,
  },
  journey: { fontFamily: "Instrument Serif", fontSize: 14, marginTop: 10 },
  amberArrow: { color: C.amber },
  bio: { fontSize: 11, opacity: 0.7, marginTop: 10, lineHeight: 1.5 },
  location: {
    fontFamily: "JetBrains Mono",
    fontSize: 9,
    color: C.muted,
    marginTop: 6,
  },

  /* Stats */
  statsRow: {
    flexDirection: "row",
    marginTop: 26,
    borderTopWidth: 1,
    borderTopColor: C.border,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    paddingVertical: 16,
  },
  statCol: { flex: 1, alignItems: "center" },
  statValue: { fontFamily: "Instrument Serif", fontSize: 32, lineHeight: 1 },
  statLabel: {
    fontFamily: "JetBrains Mono",
    fontSize: 8,
    letterSpacing: 2.5,
    color: C.muted,
    marginTop: 6,
  },

  /* Generic section */
  section: { marginTop: 28 },
  eyebrow: {
    fontFamily: "JetBrains Mono",
    fontSize: 8,
    letterSpacing: 2,
    color: C.muted,
    marginBottom: 14,
  },

  /* Developer story */
  storyBody: { flexDirection: "row" },
  accentBar: { width: 2, backgroundColor: C.amber },
  storyContent: { flex: 1, paddingLeft: 16 },
  paragraph: { fontSize: 11, lineHeight: 1.75, opacity: 0.88, marginBottom: 12 },

  /* Strengths */
  strengthRow: {
    flexDirection: "row",
    gap: 12,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  strengthNum: {
    fontFamily: "JetBrains Mono",
    fontSize: 10,
    color: C.amber,
  },
  strengthText: { flex: 1, fontSize: 11, lineHeight: 1.5 },

  /* Tech stack */
  techBlock: { marginBottom: 10 },
  techCat: {
    fontFamily: "JetBrains Mono",
    fontSize: 8,
    letterSpacing: 1.5,
    color: C.amber,
    marginBottom: 3,
  },
  techItems: { fontSize: 11, lineHeight: 1.4 },

  /* Tech evolution */
  timelineRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "flex-start" },
  timelineEntry: { flexDirection: "row", alignItems: "center", marginBottom: 10 },
  timelineArrow: { color: C.amber, fontSize: 12, marginHorizontal: 8 },
  timelineItem: { alignItems: "center" },
  timelineTech: { fontFamily: "Instrument Serif", fontSize: 14 },
  timelineYear: {
    fontFamily: "JetBrains Mono",
    fontSize: 8,
    color: C.muted,
    marginTop: 2,
  },

  /* Languages */
  langRow: { flexDirection: "row", alignItems: "center", marginBottom: 9 },
  langName: { width: 90, fontSize: 10 },
  langTrack: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(244,239,230,0.06)",
  },
  langBar: { height: 4, borderRadius: 2 },
  langPct: {
    width: 38,
    textAlign: "right",
    fontFamily: "JetBrains Mono",
    fontSize: 9,
    color: C.muted,
  },

  /* Signature projects */
  projectsRow: { flexDirection: "row", gap: 12 },
  card: {
    flex: 1,
    backgroundColor: C.bg2,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 4,
    padding: 16,
  },
  cardLabel: {
    fontFamily: "JetBrains Mono",
    fontSize: 7.5,
    letterSpacing: 1.5,
    color: C.muted,
  },
  cardName: { fontFamily: "Instrument Serif", fontSize: 18, marginTop: 8 },
  cardDesc: { fontSize: 11, opacity: 0.65, lineHeight: 1.5, marginTop: 6 },
  cardBottom: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 12 },
  langDot: { width: 6, height: 6, borderRadius: 3 },
  cardLang: { fontFamily: "JetBrains Mono", fontSize: 8, color: C.muted },
  cardStars: {
    fontFamily: "JetBrains Mono",
    fontSize: 8,
    color: C.muted,
    marginLeft: 4,
  },

  /* Unique signals */
  signalCard: {
    flexDirection: "row",
    gap: 8,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 4,
    padding: 12,
    marginBottom: 8,
  },
  signalArrow: { color: C.amber, fontSize: 11 },
  signalText: { flex: 1, fontSize: 10.5, lineHeight: 1.5, opacity: 0.85 },

  /* Footer */
  footer: {
    marginTop: 34,
    borderTopWidth: 1,
    borderTopColor: C.border,
    paddingTop: 16,
  },
  footerTitle: { fontFamily: "Instrument Serif", fontStyle: "italic", fontSize: 16 },
  footerLink: {
    fontFamily: "JetBrains Mono",
    fontSize: 9,
    color: C.amber,
    marginTop: 6,
    textDecoration: "none",
  },
  footerDate: {
    fontFamily: "JetBrains Mono",
    fontSize: 8,
    color: C.muted,
    marginTop: 6,
  },
  pageNum: {
    position: "absolute",
    bottom: 28,
    right: 56,
    fontFamily: "JetBrains Mono",
    fontSize: 8,
    color: C.muted,
  },
});

const TECH_CATEGORIES: Array<{ key: TechCategory; label: string }> = [
  { key: "frameworks", label: "Frameworks" },
  { key: "databases", label: "Databases" },
  { key: "stateManagement", label: "State Management" },
  { key: "uiLibraries", label: "UI Libraries" },
  { key: "testing", label: "Testing" },
  { key: "devops", label: "DevOps" },
  { key: "auth", label: "Auth" },
  { key: "payments", label: "Payments" },
  { key: "ai", label: "AI" },
];

export interface StoryPDFProps {
  story: GeneratedStory;
  data: ProcessedGitHubData;
}

/** Vector PDF of a developer's full GitStory. */
export function StoryPDF({ story, data }: StoryPDFProps) {
  const { user } = data;

  const paragraphs = story.narrative
    .split(/\n\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const journeyParts = story.techJourney
    .split("→")
    .map((p) => p.trim())
    .filter(Boolean);

  const stats = [
    { label: "PUBLIC REPOS", value: formatNumber(user.public_repos) },
    { label: "FOLLOWERS", value: formatNumber(user.followers) },
    { label: "TOTAL STARS", value: formatNumber(data.totalStars) },
  ];

  const techGroups = TECH_CATEGORIES.filter(
    (c) => data.techStack[c.key].length > 0,
  );

  const languages = Object.entries(data.languageDistribution)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);
  const maxPct = languages[0]?.[1] ?? 1;

  return (
    <Document
      title={`GitStory — ${user.login}`}
      author="GitStory"
      subject={`Developer story for @${user.login}`}
    >
      <Page size="A4" style={s.page} wrap>
        {/* 1. Header */}
        <View style={s.header}>
          <Text>
            <Text style={s.wordGit}>Git</Text>
            <Text style={s.wordStory}>Story</Text>
          </Text>
          <Text style={s.headerMeta}>DEVELOPER STORY · ISSUE NO. 01</Text>
        </View>

        {/* 2. Hero */}
        <View style={s.hero}>
          {/* eslint-disable-next-line jsx-a11y/alt-text */}
          <Image src={user.avatar_url} style={s.avatar} />
          <View style={s.heroInfo}>
            <Text style={s.name}>{user.name ?? user.login}</Text>
            <Text style={s.username}>@{user.login}</Text>

            {story.headline ? (
              <Text style={s.headline}>{story.headline}</Text>
            ) : null}

            <View style={s.chip}>
              <Text style={s.chipText}>
                {story.personalityTag.toUpperCase()}
              </Text>
            </View>

            <Text style={s.journey}>
              {journeyParts.map((part, i) => (
                <Text key={`${part}-${i}`}>
                  {i > 0 ? <Text style={s.amberArrow}> → </Text> : null}
                  {part}
                </Text>
              ))}
            </Text>

            {user.bio ? <Text style={s.bio}>{user.bio}</Text> : null}
            {user.location ? (
              <Text style={s.location}>{user.location}</Text>
            ) : null}
          </View>
        </View>

        {/* 3. Stats */}
        <View style={s.statsRow}>
          {stats.map((stat) => (
            <View key={stat.label} style={s.statCol}>
              <Text style={s.statValue}>{stat.value}</Text>
              <Text style={s.statLabel}>{stat.label}</Text>
            </View>
          ))}
        </View>

        {/* 4. Developer story */}
        <View style={s.section}>
          <Text style={s.eyebrow}>DEVELOPER STORY</Text>
          <View style={s.storyBody}>
            <View style={s.accentBar} />
            <View style={s.storyContent}>
              {paragraphs.map((para, i) => (
                <Text key={i} style={s.paragraph}>
                  {para}
                </Text>
              ))}
            </View>
          </View>
        </View>

        {/* 5. Strengths */}
        {story.strengths.length > 0 ? (
          <View style={s.section}>
            <Text style={s.eyebrow}>KEY STRENGTHS</Text>
            {story.strengths.map((strength, i) => (
              <View key={i} style={s.strengthRow} wrap={false}>
                <Text style={s.strengthNum}>{padIndex(i + 1)}</Text>
                <Text style={s.strengthText}>{strength}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {/* 6. Tech stack */}
        {techGroups.length > 0 ? (
          <View style={s.section}>
            <Text style={s.eyebrow}>TECH STACK</Text>
            {techGroups.map((group) => (
              <View key={group.key} style={s.techBlock} wrap={false}>
                <Text style={s.techCat}>{group.label.toUpperCase()}</Text>
                <Text style={s.techItems}>
                  {data.techStack[group.key].join(", ")}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        {/* 7. Tech evolution */}
        {data.techEvolution.length > 0 ? (
          <View style={s.section}>
            <Text style={s.eyebrow}>TECH EVOLUTION</Text>
            <View style={s.timelineRow}>
              {data.techEvolution.map((entry, i) => (
                <View key={`${entry.tech}-${i}`} style={s.timelineEntry}>
                  {i > 0 ? <Text style={s.timelineArrow}>→</Text> : null}
                  <View style={s.timelineItem}>
                    <Text style={s.timelineTech}>{entry.tech}</Text>
                    <Text style={s.timelineYear}>{entry.firstSeen}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {/* 8. Languages */}
        {languages.length > 0 ? (
          <View style={s.section}>
            <Text style={s.eyebrow}>LANGUAGES</Text>
            {languages.map(([name, pct], i) => (
              <View key={name} style={s.langRow}>
                <Text style={s.langName}>{name}</Text>
                <View style={s.langTrack}>
                  <View
                    style={[
                      s.langBar,
                      {
                        width: `${Math.max(2, (pct / maxPct) * 100)}%`,
                        backgroundColor: i === 0 ? C.amber : C.text,
                      },
                    ]}
                  />
                </View>
                <Text style={s.langPct}>{pct}%</Text>
              </View>
            ))}
          </View>
        ) : null}

        {/* 9. Signature projects */}
        {data.topRepos.length > 0 ? (
          <View style={s.section} wrap={false}>
            <Text style={s.eyebrow}>SIGNATURE PROJECTS</Text>
            <View style={s.projectsRow}>
              {data.topRepos.slice(0, 3).map((repo, i) => (
                <View key={repo.id} style={s.card}>
                  <Text style={s.cardLabel}>REPO {padIndex(i + 1)}</Text>
                  <Link src={repo.html_url} style={s.cardName}>
                    {repo.name}
                  </Link>
                  <Text style={s.cardDesc}>
                    {truncate(
                      repo.description ?? "No description provided.",
                      150,
                    )}
                  </Text>
                  <View style={s.cardBottom}>
                    <View
                      style={[
                        s.langDot,
                        { backgroundColor: pdfLanguageColor(repo.language) },
                      ]}
                    />
                    <Text style={s.cardLang}>{repo.language ?? "—"}</Text>
                    <Text style={s.cardStars}>
                      {"★ "}
                      {formatNumber(repo.stargazers_count)}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {/* 10. Unique signals */}
        {story.uniqueSignals.length > 0 ? (
          <View style={s.section}>
            <Text style={s.eyebrow}>UNIQUE SIGNALS</Text>
            {story.uniqueSignals.map((signal, i) => (
              <View key={i} style={s.signalCard} wrap={false}>
                <Text style={s.signalArrow}>↳</Text>
                <Text style={s.signalText}>{signal}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {/* 11. Footer */}
        <View style={s.footer} wrap={false}>
          <Text style={s.footerTitle}>Written by GitStory</Text>
          <Link src={storyUrl(user.login)} style={s.footerLink}>
            {SITE_HOST}/story/{user.login}
          </Link>
          <Text style={s.footerDate}>
            Generated{" "}
            {new Date(story.generatedAt).toLocaleDateString("en-US", {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </Text>
        </View>

        {/* Page number — repeats on every page */}
        <Text
          style={s.pageNum}
          fixed
          render={({ pageNumber, totalPages }) =>
            `${pageNumber} / ${totalPages}`
          }
        />
      </Page>
    </Document>
  );
}

export default StoryPDF;
