import { after } from "next/server";
import {
  connectDB,
  isDbConfigured,
  LEGACY_STORY_FIELDS,
  Story,
  type StoryDoc,
} from "@/lib/mongodb";
import { fetchGitHubData } from "@/services/github.service";
import {
  fallbackStory,
  generateStory,
  isSparseProfile,
  privateChaptersStory,
} from "@/services/ai.service";
import { isValidUsername, normalizeUsername } from "@/lib/username";
import type { GeneratedStory, ProcessedGitHubData } from "@/types";

/** A cached story is served as-is for this long before regeneration. */
export const STORY_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** A manual "Refresh story" is refused until the cached copy is this old. */
export const REFRESH_COOLDOWN_MS = 24 * 60 * 60 * 1000;

export interface CachedStory {
  story: GeneratedStory;
  github: ProcessedGitHubData;
  generatedAt: Date;
  viewCount: number;
  /** The story is a local fallback and should be retried against the AI. */
  provisional: boolean;
}

export type StoryLoad =
  | ({ status: "ok"; fromCache: boolean; stale: boolean } & CachedStory)
  | { status: "invalid" }
  | { status: "not-found" }
  | { status: "rate-limited" }
  | { status: "error" };

/* ============================================================ *
 * Reads
 * ============================================================ */

/**
 * A cached row is only usable if it carries both the story and the GitHub
 * snapshot needed to render the page. Rows written by the older flat schema
 * have neither, so they read as a miss and get rewritten on next generation.
 */
function toCachedStory(doc: StoryDoc | null): CachedStory | null {
  if (!doc?.story || !doc.githubSnapshot) return null;
  if (typeof doc.story.narrative !== "string") return null;
  if (!Array.isArray(doc.story.strengths)) return null;
  return {
    story: doc.story,
    github: doc.githubSnapshot,
    generatedAt: new Date(doc.generatedAt),
    viewCount: doc.viewCount ?? 0,
    provisional: doc.provisional === true,
  };
}

/**
 * Read a story from cache and nothing else — never hits GitHub or the AI.
 *
 * This is the only lookup the OG image route and metadata are allowed to use:
 * crawlers hammer those URLs, and a miss must stay cheap.
 */
export async function readCachedStory(
  username: string,
): Promise<CachedStory | null> {
  if (!isDbConfigured()) return null;
  const key = normalizeUsername(username);
  if (!isValidUsername(key)) return null;

  try {
    await connectDB();
    const doc = await Story.findOne({ username: key }).lean<StoryDoc>().exec();
    return toCachedStory(doc);
  } catch (err) {
    console.error(`[story-cache] read failed for "${key}":`, err);
    return null;
  }
}

/** Total number of stories ever generated. Returns null if unavailable. */
export async function countStories(): Promise<number | null> {
  if (!isDbConfigured()) return null;
  try {
    await connectDB();
    return await Story.estimatedDocumentCount().exec();
  } catch (err) {
    console.error("[story-cache] count failed:", err);
    return null;
  }
}

/** True when a cached story is old enough to be manually refreshed. */
export function canRefresh(generatedAt: Date): boolean {
  return Date.now() - generatedAt.getTime() >= REFRESH_COOLDOWN_MS;
}

/* ============================================================ *
 * Writes
 * ============================================================ */

async function saveStory(
  key: string,
  story: GeneratedStory,
  github: ProcessedGitHubData,
  provisional: boolean,
): Promise<void> {
  if (!isDbConfigured()) return;
  try {
    await connectDB();
    await Story.updateOne(
      { username: key },
      {
        $set: {
          username: key,
          story,
          githubSnapshot: github,
          generatedAt: story.generatedAt,
          provisional,
        },
        $setOnInsert: { viewCount: 0 },
        $unset: Object.fromEntries(LEGACY_STORY_FIELDS.map((f) => [f, ""])),
      },
      { upsert: true },
    ).exec();
  } catch (err) {
    // A failed write costs a regeneration next time, nothing more.
    console.error(`[story-cache] write failed for "${key}":`, err);
  }
}

/**
 * Count a view without blocking the response. The increment runs after the
 * page has been streamed, so a slow or failing database never delays a render.
 */
export function recordView(username: string): void {
  if (!isDbConfigured()) return;
  const key = normalizeUsername(username);
  if (!isValidUsername(key)) return;

  const increment = async () => {
    try {
      await connectDB();
      await Story.updateOne(
        { username: key },
        { $inc: { viewCount: 1 } },
      ).exec();
    } catch (err) {
      console.error(`[story-cache] view count failed for "${key}":`, err);
    }
  };

  try {
    after(increment);
  } catch {
    // Outside a request scope (e.g. a script) — drop the count silently.
  }
}

/* ============================================================ *
 * Generation
 * ============================================================ */

/**
 * Fetch GitHub data and write a story from it. Degrades in two steps: a
 * profile with no public code of its own gets an honest short narrative
 * without burning AI tokens, and an AI outage falls back to the local
 * deterministic story.
 *
 * @param snapshot A still-fresh GitHub snapshot to reuse instead of crawling
 *                 again. Retrying a provisional story costs one AI call this
 *                 way rather than another ~50 GitHub requests.
 */
async function generate(
  key: string,
  snapshot: ProcessedGitHubData | null,
): Promise<
  | {
      ok: true;
      story: GeneratedStory;
      github: ProcessedGitHubData;
      provisional: boolean;
    }
  | { ok: false; reason: "not-found" | "rate-limited" | "error" }
> {
  let github: ProcessedGitHubData;
  if (snapshot) {
    github = snapshot;
  } else {
    try {
      github = await fetchGitHubData(key);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (message === "USER_NOT_FOUND") {
        return { ok: false, reason: "not-found" };
      }
      if (message === "RATE_LIMITED") {
        return { ok: false, reason: "rate-limited" };
      }
      console.error(`[story-cache] GitHub fetch failed for "${key}":`, err);
      return { ok: false, reason: "error" };
    }
  }

  if (isSparseProfile(github)) {
    return {
      ok: true,
      story: privateChaptersStory(github),
      github,
      provisional: false,
    };
  }

  try {
    return {
      ok: true,
      story: await generateStory(github),
      github,
      provisional: false,
    };
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    console.warn(
      `[story-cache] AI generation unavailable for "${key}" — serving fallback. Reason: ${reason}`,
    );
    // The snapshot is still worth keeping; the story is marked provisional so
    // it upgrades itself the moment AI generation works again.
    return { ok: true, story: fallbackStory(github), github, provisional: true };
  }
}

/**
 * The full story flow: normalize, serve a fresh cache hit, otherwise
 * regenerate and persist.
 *
 * When regeneration fails but a stale cached copy exists, the stale copy wins
 * over an error page — a week-old story beats no story.
 *
 * @param force Bypass the freshness check and regenerate (used by "Refresh
 *              story", which enforces its own 24h cooldown before calling).
 */
export async function loadStory(
  rawUsername: string,
  { force = false }: { force?: boolean } = {},
): Promise<StoryLoad> {
  const key = normalizeUsername(rawUsername);
  if (!isValidUsername(key)) return { status: "invalid" };

  const cached = await readCachedStory(key);
  const fresh =
    cached !== null && Date.now() - cached.generatedAt.getTime() < STORY_TTL_MS;

  // A fresh, AI-written story needs no work at all.
  if (cached && fresh && !cached.provisional && !force) {
    return { status: "ok", fromCache: true, stale: false, ...cached };
  }

  // A fresh snapshot is reusable even when the story it produced is not:
  // retrying a provisional story should not re-crawl GitHub. A forced
  // refresh always re-crawls, since fresh GitHub data is the point.
  const reusableSnapshot =
    cached && fresh && cached.provisional && !force ? cached.github : null;

  const result = await generate(key, reusableSnapshot);

  if (!result.ok) {
    // Serve stale over nothing whenever we have something on file.
    if (cached && result.reason !== "not-found") {
      return { status: "ok", fromCache: true, stale: true, ...cached };
    }
    return { status: result.reason };
  }

  await saveStory(key, result.story, result.github, result.provisional);

  return {
    status: "ok",
    fromCache: false,
    stale: false,
    story: result.story,
    github: result.github,
    generatedAt: result.story.generatedAt,
    viewCount: cached?.viewCount ?? 0,
    provisional: result.provisional,
  };
}
