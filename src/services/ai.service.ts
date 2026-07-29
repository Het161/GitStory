import type { GeneratedStory, ProcessedGitHubData } from "@/types";

/* Groq exposes an OpenAI-compatible chat completions endpoint. */
const GROQ_API = "https://api.groq.com/openai/v1/chat/completions";

/**
 * Default model. Chosen because the prompt below embeds its writing
 * instructions *inside* the JSON values — llama-3.3-70b follows that pattern,
 * whereas the gpt-oss reasoning models echo the instructions back as content.
 * Override with GROQ_MODEL.
 */
const DEFAULT_MODEL = "llama-3.3-70b-versatile";

// The richer story (5 paragraphs + strengths + signals) needs more headroom.
const MAX_TOKENS = 2400;

interface GroqResponse {
  choices?: Array<{
    message?: { content?: string };
    finish_reason?: string;
  }>;
}

interface StoryJSON {
  narrative: string;
  personalityTag: string;
  techJourney: string;
  headline: string;
  strengths: string[];
  uniqueSignals: string[];
}

/* ============================================================ *
 * Prompt
 * ============================================================ */

function buildPrompt(data: ProcessedGitHubData): string {
  return `You are a senior engineer writing a detailed, insightful developer story based on deep GitHub analysis. This is not a generic bio — it must reference SPECIFIC technical signals from the data.

=== DEVELOPER DATA ===

PROFILE:
- Username: ${data.user.login}
- Name: ${data.user.name}
- Bio: ${data.user.bio}
- Location: ${data.user.location}
- Account age: ${data.accountAgeYears} years
- Public repos: ${data.user.public_repos}
- Total stars: ${data.totalStars}
- Followers: ${data.user.followers}, Following: ${data.user.following}
- Organizations: ${data.organizations.join(", ") || "None"}

TECH STACK (extracted from package.json, requirements.txt, etc.):
- Frameworks: ${data.techStack.frameworks.join(", ")}
- State management: ${data.techStack.stateManagement.join(", ")}
- UI libraries: ${data.techStack.uiLibraries.join(", ")}
- Databases: ${data.techStack.databases.join(", ")}
- Testing: ${data.techStack.testing.join(", ")}
- DevOps: ${data.techStack.devops.join(", ")}
- Auth: ${data.techStack.auth.join(", ")}
- Payments: ${data.techStack.payments.join(", ")}
- AI libraries: ${data.techStack.ai.join(", ")}

LANGUAGE DISTRIBUTION (by code volume):
${Object.entries(data.languageDistribution)
  .map(([k, v]) => `- ${k}: ${v}%`)
  .join("\n")}

TECH EVOLUTION (in order of adoption):
${data.techEvolution.map((t) => `- ${t.tech} (first used ${t.firstSeen})`).join("\n")}

DEEP REPO ANALYSIS (top projects):
${data.deepRepos
  .slice(0, 8)
  .map(
    (r) => `
- ${r.name}: ${r.description}
  Stars: ${r.stars} | Forks: ${r.forks} | Active: ${r.isActive} | Production-grade: ${r.isProductionGrade}
  Tech: ${r.techStack.join(", ")}
  Languages: ${Object.keys(r.languagesByBytes).slice(0, 4).join(", ")}
  CI: ${r.hasCI}, Tests: ${r.hasTests}, README: ${r.hasReadme}
  README excerpt: ${r.readmePreview?.slice(0, 200)}
  Recent commits: ${r.recentCommitCount}, Authors: ${r.uniqueAuthors}
`,
  )
  .join("")}

CONTRIBUTION PATTERNS:
- Total contributions last year: ${data.contributionPatterns.totalLastYear}
- Longest streak: ${data.contributionPatterns.longestStreak} days
- Current streak: ${data.contributionPatterns.currentStreak} days
- Most active day: ${data.contributionPatterns.mostActiveDayOfWeek}
- Most active month: ${data.contributionPatterns.mostActiveMonth}

BUILDER PROFILE:
- Shipper score: ${data.builderProfile.shipperScore}/100
- Explorer score: ${data.builderProfile.explorerScore}/100
- Collaborator score: ${data.builderProfile.collaboratorScore}/100
- Open source score: ${data.builderProfile.openSourceScore}/100
- Specialization: ${data.builderProfile.specialization}
- Primary domain: ${data.builderProfile.primaryDomain}

=== YOUR TASK ===

Return ONLY valid JSON (no markdown, no backticks, no ** emphasis anywhere).

The quoted text inside each field below describes what to write — it is an
instruction, not content. Never copy an example phrase into your answer; every
claim must come from the DEVELOPER DATA above. If the data doesn't support a
claim, leave it out rather than inventing one.

{
  "narrative": "5 detailed paragraphs separated by \\n\\n. Each paragraph must reference SPECIFIC repos, technologies, or patterns from the data above. Do NOT be generic.\\n\\nPara 1 — Technical Origin: Where they started (first language, first repos), and the early arc of their learning. Mention specific tech transitions with years.\\n\\nPara 2 — Builder Profile: What kind of engineer they are based on EVIDENCE. Reference their actual tech stack (e.g. 'Their use of Prisma alongside TanStack Query signals...'). Mention specific repos by name and what they show.\\n\\nPara 3 — Signature Work: Walk through 2-3 of their most significant repos in detail. What they built, what tech they chose, what it reveals about how they think. Reference README excerpts where insightful.\\n\\nPara 4 — Patterns & Habits: Their working rhythm — commit patterns, streaks, day-of-week patterns, solo vs collaborative work. What does the data say about their discipline and approach?\\n\\nPara 5 — Trajectory: Where they're clearly heading based on the most recent repos and tech adoption curve. Be specific about which technologies they're investing in lately.\\n\\nTONE: Insightful, technical, specific. Like a senior engineer who actually studied their work. Avoid clichés like 'passionate developer' or 'loves coding'. Use concrete technical observations.",

  "personalityTag": "A 3-4 word label rooted in EVIDENCE from the data. Examples: 'The Production-Grade Shipper', 'The Backend Polyglot', 'The AI Integrator', 'The Full-Stack Pragmatist'. NOT generic like 'The Passionate Coder'.",

  "techJourney": "A one-line tech evolution string with → arrows. Pull from actual techEvolution data. Format: 'Python → JavaScript → React → Next.js → AI Integrations'. 4-6 stops max.",

  "headline": "A single bold one-sentence summary of this developer in 12 words or fewer. Should feel like a magazine subtitle.",

  "strengths": ["3-5 specific technical strengths backed by data, e.g. 'Production-ready frontend architecture with Next.js + TanStack Query', 'Multi-tenant SaaS patterns visible in 3 repos'"],

  "uniqueSignals": ["2-4 unique or unusual things that stand out about this developer's GitHub, e.g. 'Razorpay integration across multiple projects suggests India-focused commerce expertise', 'Consistent README quality across all repos'"]
}`;
}

/* ============================================================ *
 * Response parsing
 * ============================================================ */

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((v) => typeof v === "string");
}

/**
 * Strip markdown emphasis and wrapping quotes the model sometimes adds.
 * These fields are rendered as plain text in the hero and burned into the OG
 * image, so a stray `**` shows up literally.
 */
function cleanText(value: string): string {
  return value
    .replace(/\*\*|__/g, "")
    .replace(/`/g, "")
    .replace(/^["'\s]+|["'\s]+$/g, "")
    .trim();
}

function parseStoryJSON(raw: string): StoryJSON {
  let text = raw.trim();

  if (text.startsWith("```")) {
    text = text
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }

  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("AI response did not contain a JSON object");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text.slice(start, end + 1));
  } catch {
    throw new Error("Failed to parse AI response as JSON");
  }

  if (typeof parsed !== "object" || parsed === null) {
    throw new Error("AI response JSON is not an object");
  }
  const obj = parsed as Record<string, unknown>;

  if (
    typeof obj.narrative !== "string" ||
    typeof obj.personalityTag !== "string" ||
    typeof obj.techJourney !== "string" ||
    typeof obj.headline !== "string" ||
    !isStringArray(obj.strengths) ||
    !isStringArray(obj.uniqueSignals)
  ) {
    throw new Error("AI response JSON is missing required fields");
  }

  return {
    // Paragraph breaks are load-bearing in the narrative, so only emphasis
    // markers are stripped there.
    narrative: obj.narrative.replace(/\*\*|__/g, "").trim(),
    personalityTag: cleanText(obj.personalityTag),
    techJourney: cleanText(obj.techJourney),
    headline: cleanText(obj.headline),
    strengths: obj.strengths.map(cleanText).filter(Boolean),
    uniqueSignals: obj.uniqueSignals.map(cleanText).filter(Boolean),
  };
}

/* ============================================================ *
 * Story generation
 * ============================================================ */

/**
 * Generate a deep developer story from processed GitHub data via Groq.
 * Throws if `GROQ_API_KEY` is missing or the response can't be parsed —
 * callers degrade to `fallbackStory`.
 */
export async function generateStory(
  data: ProcessedGitHubData,
): Promise<GeneratedStory> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error("GROQ_API_KEY is not defined");
  }

  const res = await fetch(GROQ_API, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.GROQ_MODEL?.trim() || DEFAULT_MODEL,
      max_completion_tokens: MAX_TOKENS,
      // Constrain the decoder to valid JSON so a stray preamble can't break
      // parsing. parseStoryJSON still runs as a safety net.
      response_format: { type: "json_object" },
      messages: [{ role: "user", content: buildPrompt(data) }],
    }),
  });

  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`Groq API error: ${res.status} ${detail}`);
  }

  const json = (await res.json()) as GroqResponse;
  const choice = json.choices?.[0];

  // A truncated response yields half a JSON object; fail loudly so the caller
  // serves the fallback rather than a story missing its final paragraphs.
  if (choice?.finish_reason === "length") {
    throw new Error("Groq response hit the token limit before completing");
  }

  const story = parseStoryJSON(choice?.message?.content ?? "");

  return {
    username: data.user.login,
    narrative: story.narrative,
    personalityTag: story.personalityTag,
    techJourney: story.techJourney,
    headline: story.headline,
    strengths: story.strengths,
    uniqueSignals: story.uniqueSignals,
    generatedAt: new Date(),
  };
}

/* ============================================================ *
 * Sparse profiles
 * ============================================================ */

/**
 * True when there is too little public material to write a real story from —
 * no public repos at all, or nothing but forks with no code of their own.
 */
export function isSparseProfile(data: ProcessedGitHubData): boolean {
  const ownRepos = data.repos.filter((r) => !r.fork);
  return ownRepos.length === 0;
}

/**
 * A short, honest story for developers whose work is mostly private. Written
 * locally rather than by the AI — there is nothing for a model to analyze,
 * and an empty page reads worse than an acknowledged absence.
 */
export function privateChaptersStory(
  data: ProcessedGitHubData,
): GeneratedStory {
  const { user, contributionPatterns, accountAgeYears, repos } = data;
  const name = user.name ?? user.login;
  const forks = repos.filter((r) => r.fork).length;
  const contributions = contributionPatterns.totalLastYear;

  const para1 = `${name} has held a GitHub account for ${accountAgeYears} years, but the public record is nearly bare — ${
    user.public_repos === 0
      ? "no public repositories at all"
      : `${user.public_repos} public ${user.public_repos === 1 ? "repository" : "repositories"}${forks > 0 ? `, ${forks} of them forks` : ""}`
  }. This is not an empty story. It is a private one.`;

  const para2 =
    contributions > 0
      ? `The contribution graph still moves: ${contributions} contributions in the last year${
          contributionPatterns.longestStreak > 1
            ? `, with a longest streak of ${contributionPatterns.longestStreak} days`
            : ""
        }. That work exists — in private repositories, on company infrastructure, behind a VPN. The commits are real; only the audience is restricted.`
      : `There are no public contributions on record for the past year either. Whatever ${name} builds, they build it somewhere this page cannot see — and plenty of the best engineering work never gets a public URL.`;

  const para3 = `${
    user.bio ? `Their bio reads: "${user.bio}". ` : ""
  }GitStory can only read what GitHub publishes. To write the fuller version of this issue, ${name} would need to open a repository or two — until then, the interesting chapters stay unpublished.`;

  return {
    username: user.login,
    narrative: [para1, para2, para3].join("\n\n"),
    personalityTag: "The Private Chapters",
    techJourney:
      data.techEvolution.length > 0
        ? data.techEvolution
            .slice(0, 5)
            .map((t) => t.tech)
            .join(" → ")
        : "Unpublished",
    headline: "A developer whose best work is behind closed doors.",
    strengths:
      contributions > 0
        ? [`${contributions} contributions logged in the last year`]
        : [],
    uniqueSignals: [
      user.public_repos === 0
        ? "No public repositories — activity is entirely private"
        : "Public presence is minimal relative to account age",
      ...(user.followers > 0
        ? [`${user.followers} followers despite a private footprint`]
        : []),
    ],
    generatedAt: new Date(),
  };
}

/* ============================================================ *
 * Deterministic fallback (no API required)
 * ============================================================ */

/**
 * Turn a specialization into a role noun that reads correctly in a sentence.
 * Some values are already nouns ("AI Engineer", "C Developer"); the rest are
 * bare adjectives ("Full-stack", "Frontend") that need the noun appended.
 */
function roleNoun(specialization: string): string {
  return /engineer|developer|generalist/i.test(specialization)
    ? specialization
    : `${specialization} developer`;
}

/**
 * Deterministic, no-API fallback story built from the deep GitHub data.
 * Used when AI generation is unavailable so the page still renders fully.
 */
export function fallbackStory(data: ProcessedGitHubData): GeneratedStory {
  const {
    user,
    builderProfile,
    techStack,
    techEvolution,
    contributionPatterns,
    deepRepos,
    accountAgeYears,
    totalStars,
    organizations,
  } = data;

  const name = user.name ?? user.login;
  const firstTech = techEvolution[0]?.tech ?? "code";
  const latestTech =
    techEvolution[techEvolution.length - 1]?.tech ?? firstTech;
  const allTech = Object.values(techStack).flat();
  const rankedRepos = [...deepRepos].sort((a, b) => b.stars - a.stars);
  const flagship = rankedRepos[0];
  const activeRepos = deepRepos.filter((r) => r.isActive);

  const para1 = `${name} has been building on GitHub for roughly ${accountAgeYears} years, beginning in ${firstTech}${
    techEvolution[1] ? ` before broadening into ${techEvolution[1].tech}` : ""
  }. Across ${user.public_repos} public repositories the early work reads like deliberate practice — small experiments that grew steadily more intentional.`;

  const role = roleNoun(builderProfile.specialization);

  const para2 = `The data points to ${role.toLowerCase()} work in the ${builderProfile.primaryDomain} space. ${
    allTech.length > 0
      ? `Their stack — ${allTech.slice(0, 6).join(", ")} — shows considered tooling choices rather than defaults.`
      : "Their repositories favor momentum and shipping over heavy tooling."
  } A shipper score of ${builderProfile.shipperScore}/100 and explorer score of ${builderProfile.explorerScore}/100 frame how they balance polish against breadth.`;

  const para3 = flagship
    ? `${flagship.name} stands out${
        flagship.description ? ` — ${flagship.description}` : ""
      }. It carries ${flagship.stars} stars and is built with ${
        flagship.techStack.length > 0
          ? flagship.techStack.slice(0, 4).join(", ")
          : (flagship.language ?? "a focused stack")
      }${flagship.isProductionGrade ? ", and reads as production-grade — README, CI, tests, and a license all in place" : ""}. ${
        rankedRepos[1]
          ? `${rankedRepos[1].name} is another anchor in the portfolio.`
          : ""
      }`
    : `Their repositories are early-stage but consistent, with the seeds of a recognizable engineering style.`;

  const para4 = `Over the last year they logged ${contributionPatterns.totalLastYear} contributions, with a longest streak of ${contributionPatterns.longestStreak} days${
    contributionPatterns.mostActiveDayOfWeek !== "—"
      ? ` and a clear ${contributionPatterns.mostActiveDayOfWeek} rhythm`
      : ""
  }. With ${activeRepos.length} of their top repos pushed recently, the picture is of steady, self-directed output rather than bursts.`;

  const para5 = `Lately the work leans toward ${latestTech}${
    techStack.ai.length > 0
      ? ` and AI integration (${techStack.ai.join(", ")})`
      : ""
  }. The trajectory suggests a developer consolidating their craft — fewer throwaway experiments, more sustained, intentional builds.`;

  const personalityTag =
    techStack.ai.length >= 2
      ? "The AI Integrator"
      : builderProfile.shipperScore >= 60
        ? "The Production-Grade Shipper"
        : builderProfile.explorerScore >= 70
          ? "The Polyglot Explorer"
          : builderProfile.collaboratorScore >= 50
            ? "The Collaborative Engineer"
            : builderProfile.specialization === "Full-stack"
              ? "The Full-Stack Pragmatist"
              : "The Pragmatic Builder";

  const techJourney =
    techEvolution.length > 0
      ? techEvolution
          .slice(0, 5)
          .map((t) => t.tech)
          .join(" → ")
      : "Exploring → Building → Shipping";

  const headline = `${/^[aeiou]/i.test(role) ? "An" : "A"} ${role} shipping ${
    builderProfile.primaryDomain
  } work with ${allTech[0] ?? firstTech}.`;

  const strengthPool: string[] = [];
  if (techStack.frameworks.length > 0) {
    strengthPool.push(
      `Builds with ${techStack.frameworks.slice(0, 3).join(", ")}`,
    );
  }
  if (techStack.databases.length > 0) {
    strengthPool.push(
      `Data-layer experience across ${techStack.databases.slice(0, 3).join(", ")}`,
    );
  }
  if (techStack.ai.length > 0) {
    strengthPool.push(`AI integration with ${techStack.ai.join(", ")}`);
  }
  if (techStack.testing.length > 0) {
    strengthPool.push(`Tests projects with ${techStack.testing.join(", ")}`);
  }
  if (builderProfile.shipperScore >= 40) {
    strengthPool.push(
      `Production-grade habits (${builderProfile.shipperScore}/100 shipper score)`,
    );
  }
  strengthPool.push(`${totalStars} stars earned across public work`);
  strengthPool.push("Consistent, self-directed open-source output");
  const strengths = [...new Set(strengthPool)].slice(0, 5);

  const signalPool: string[] = [];
  if (contributionPatterns.longestStreak > 7) {
    signalPool.push(
      `A ${contributionPatterns.longestStreak}-day longest contribution streak`,
    );
  }
  if (contributionPatterns.mostActiveDayOfWeek !== "—") {
    signalPool.push(
      `Most active on ${contributionPatterns.mostActiveDayOfWeek}s`,
    );
  }
  if (organizations.length > 0) {
    signalPool.push(
      `Active across ${organizations.length} organization${organizations.length > 1 ? "s" : ""}`,
    );
  }
  if (flagship) {
    signalPool.push(
      `${flagship.name} is the standout project (${flagship.stars} stars)`,
    );
  }
  signalPool.push(`Adopted ${techEvolution.length} languages over time`);
  const uniqueSignals = [...new Set(signalPool)].slice(0, 4);

  return {
    username: user.login,
    narrative: [para1, para2, para3, para4, para5].join("\n\n"),
    personalityTag,
    techJourney,
    headline,
    strengths: strengths.length > 0 ? strengths : ["Active open-source builder"],
    uniqueSignals:
      uniqueSignals.length > 0
        ? uniqueSignals
        : ["A steadily growing GitHub footprint"],
    generatedAt: new Date(),
  };
}
