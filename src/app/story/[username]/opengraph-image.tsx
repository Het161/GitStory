import { ImageResponse } from "next/og";
import { readCachedStory } from "@/lib/story-cache";
import { normalizeUsername } from "@/lib/username";
import { formatNumber } from "@/lib/utils";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "GitStory — an AI-written developer story";

/* Editorial palette, mirrored from the dark theme in globals.css. */
const INK = "#0a0a0a";
const PAPER = "#f4efe6";
const AMBER = "#f5b544";
const MUTED = "#8a8278";
const RULE = "rgba(244, 239, 230, 0.16)";

const CACHE_HEADERS = {
  "Cache-Control": "public, s-maxage=86400, stale-while-revalidate",
};

interface FontSpec {
  name: string;
  data: ArrayBuffer;
  weight: 400;
  style: "normal";
}

/**
 * Pull a subsetted TrueType face straight from Google Fonts. Satori cannot
 * read woff2, so the request deliberately omits a modern User-Agent to get
 * TTF back, and `text` keeps the payload to the glyphs actually drawn.
 *
 * Returns null on any failure — a missing typeface downgrades the card to a
 * system font, which is far better than a failed image for a crawler.
 */
async function loadFont(
  family: string,
  text: string,
): Promise<FontSpec | null> {
  try {
    const url = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(
      family,
    )}&text=${encodeURIComponent(text)}`;
    const css = await fetch(url, { cache: "force-cache" }).then((r) => r.text());
    const src = css.match(
      /src:\s*url\((https:\/\/[^)]+)\)\s*format\('(?:truetype|opentype)'\)/,
    )?.[1];
    if (!src) return null;

    const data = await fetch(src, { cache: "force-cache" }).then((r) =>
      r.arrayBuffer(),
    );
    return { name: family, data, weight: 400, style: "normal" };
  } catch {
    return null;
  }
}

/**
 * Inline the avatar as a data URI. Satori would otherwise fetch it while
 * rasterizing, where a failure takes the whole image down with it.
 */
async function loadAvatar(url: string): Promise<string | null> {
  try {
    const res = await fetch(`${url}${url.includes("?") ? "&" : "?"}s=240`, {
      cache: "force-cache",
    });
    if (!res.ok) return null;
    const type = res.headers.get("content-type") ?? "image/png";
    const base64 = Buffer.from(await res.arrayBuffer()).toString("base64");
    return `data:${type};base64,${base64}`;
  } catch {
    return null;
  }
}

/** Trim a headline to something that fits two lines on the card. */
function fitHeadline(value: string, max = 96): string {
  const text = value.replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}

function Masthead({ issue }: { issue: string }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
      }}
    >
      <div
        style={{
          display: "flex",
          fontFamily: "JetBrains Mono",
          fontSize: 26,
          letterSpacing: 8,
          color: PAPER,
        }}
      >
        GITSTORY
      </div>
      <div
        style={{
          display: "flex",
          fontFamily: "JetBrains Mono",
          fontSize: 18,
          letterSpacing: 5,
          color: MUTED,
        }}
      >
        {issue}
      </div>
    </div>
  );
}

function Rule({ marginTop = 0 }: { marginTop?: number }) {
  return (
    <div style={{ display: "flex", height: 1, background: RULE, marginTop }} />
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div
        style={{
          display: "flex",
          fontFamily: "Instrument Serif",
          fontSize: 44,
          color: PAPER,
        }}
      >
        {value}
      </div>
      <div
        style={{
          display: "flex",
          fontFamily: "JetBrains Mono",
          fontSize: 15,
          letterSpacing: 4,
          color: MUTED,
        }}
      >
        {label}
      </div>
    </div>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100%",
        background: INK,
        padding: "56px 64px",
        color: PAPER,
      }}
    >
      {children}
    </div>
  );
}

interface PageProps {
  params: Promise<{ username: string }>;
}

/**
 * Social preview card for a story.
 *
 * This route reads the cache and nothing else. Crawlers hit OG URLs hard and
 * repeatedly, so a miss must never be allowed to trigger a GitHub crawl or an
 * AI generation — it falls back to a generic cover instead.
 */
export default async function Image({ params }: PageProps) {
  const { username } = await params;
  const handle = normalizeUsername(username);
  const cached = await readCachedStory(handle);

  /* ---- Miss: generic cover, zero external work ---- */
  if (!cached) {
    const text = `GITSTORY ISSUE NO. 01 Read @${handle}'s GitStory An AI-written developer story from public commits.`;
    const [serif, mono] = await Promise.all([
      loadFont("Instrument Serif", text),
      loadFont("JetBrains Mono", text),
    ]);

    return new ImageResponse(
      (
        <Shell>
          <Masthead issue="ISSUE NO. 01" />
          <Rule marginTop={28} />
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              justifyContent: "center",
              gap: 24,
            }}
          >
            <div
              style={{
                display: "flex",
                fontFamily: "Instrument Serif",
                fontSize: 86,
                lineHeight: 1.05,
                color: PAPER,
              }}
            >
              Read @{handle}&apos;s GitStory
            </div>
            <div
              style={{
                display: "flex",
                fontFamily: "JetBrains Mono",
                fontSize: 22,
                color: MUTED,
              }}
            >
              An AI-written developer story from public commits.
            </div>
          </div>
          <Rule />
          <div
            style={{
              display: "flex",
              marginTop: 24,
              fontFamily: "JetBrains Mono",
              fontSize: 17,
              letterSpacing: 4,
              color: AMBER,
            }}
          >
            NOT YET WRITTEN
          </div>
        </Shell>
      ),
      {
        ...size,
        headers: CACHE_HEADERS,
        fonts: [serif, mono].filter((f): f is FontSpec => f !== null),
      },
    );
  }

  /* ---- Hit: the real cover ---- */
  const { story, github } = cached;
  const user = github.user;
  const displayName = user.name ?? user.login;
  const headline = fitHeadline(story.headline || story.personalityTag);
  const topLanguage =
    Object.entries(github.languageDistribution).sort(
      (a, b) => b[1] - a[1],
    )[0]?.[0] ?? "—";

  const stats = [
    { value: formatNumber(user.public_repos), label: "REPOS" },
    { value: formatNumber(github.totalStars), label: "STARS" },
    { value: topLanguage, label: "TOP LANGUAGE" },
  ];

  const issue = `ISSUE — ${story.personalityTag.toUpperCase()}`;
  const glyphs = [
    "GITSTORY",
    issue,
    displayName,
    `@${user.login}`,
    headline,
    ...stats.flatMap((s) => [s.value, s.label]),
  ].join(" ");

  const [serif, mono, avatar] = await Promise.all([
    loadFont("Instrument Serif", glyphs),
    loadFont("JetBrains Mono", glyphs),
    loadAvatar(user.avatar_url),
  ]);

  return new ImageResponse(
    (
      <Shell>
        <Masthead issue={issue} />
        <Rule marginTop={28} />

        <div
          style={{
            display: "flex",
            flex: 1,
            alignItems: "center",
            gap: 48,
            paddingTop: 8,
          }}
        >
          {avatar && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatar}
              alt=""
              width={188}
              height={188}
              style={{
                width: 188,
                height: 188,
                borderRadius: "50%",
                border: `3px solid ${AMBER}`,
              }}
            />
          )}

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              gap: 14,
            }}
          >
            <div
              style={{
                display: "flex",
                fontFamily: "JetBrains Mono",
                fontSize: 21,
                color: AMBER,
              }}
            >
              @{user.login}
            </div>
            <div
              style={{
                display: "flex",
                fontFamily: "Instrument Serif",
                fontSize: 74,
                lineHeight: 1.02,
                color: PAPER,
              }}
            >
              {displayName}
            </div>
            <div
              style={{
                display: "flex",
                fontFamily: "Instrument Serif",
                fontSize: 32,
                lineHeight: 1.3,
                color: "rgba(244, 239, 230, 0.82)",
              }}
            >
              {headline}
            </div>
          </div>
        </div>

        <Rule />
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginTop: 26,
          }}
        >
          {stats.map((stat) => (
            <Stat key={stat.label} value={stat.value} label={stat.label} />
          ))}
        </div>
      </Shell>
    ),
    {
      ...size,
      headers: CACHE_HEADERS,
      fonts: [serif, mono].filter((f): f is FontSpec => f !== null),
    },
  );
}
