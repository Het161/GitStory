import { type NextRequest, NextResponse } from "next/server";
import { fetchGitHubData } from "@/services/github.service";
import { fallbackStory, generateStory } from "@/services/ai.service";
import { connectDB, isDbConfigured, Story } from "@/lib/mongodb";
import type { GeneratedStory } from "@/types";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

/**
 * POST /api/story  body: { username: string }
 * Returns a cached story (< 24h old) or generates, persists, and returns a new one.
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  let username: string | undefined;
  try {
    const body = (await req.json()) as { username?: unknown };
    if (typeof body.username === "string") {
      username = body.username.trim();
    }
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 },
    );
  }

  if (!username) {
    return NextResponse.json(
      { error: "Username is required" },
      { status: 400 },
    );
  }

  try {
    // 1. Return a fresh cached story if one exists.
    if (isDbConfigured()) {
      try {
        await connectDB();
        const cached = await Story.findOne({ username })
          .lean<GeneratedStory>()
          .exec();
        if (
          cached &&
          Array.isArray(cached.strengths) && // skip pre-upgrade cache shape
          Date.now() - new Date(cached.generatedAt).getTime() < ONE_DAY_MS
        ) {
          return NextResponse.json(cached);
        }
      } catch (dbErr) {
        console.error("MongoDB read failed (continuing):", dbErr);
      }
    }

    // 2. Fetch GitHub data, then generate the story. If the AI call fails
    //    (e.g. no Anthropic credits), degrade to a local fallback story
    //    instead of erroring — the page still renders fully.
    const data = await fetchGitHubData(username);

    let story: GeneratedStory;
    let isFallback = false;
    try {
      story = await generateStory(data);
    } catch (aiErr) {
      isFallback = true;
      story = fallbackStory(data);
      const reason = aiErr instanceof Error ? aiErr.message : String(aiErr);
      console.warn(
        `[api/story] AI generation unavailable for "${username}" — serving fallback story. Reason: ${reason}`,
      );
    }

    // 3. Persist real AI stories only — never cache the fallback, so the
    //    story upgrades automatically once AI generation works again.
    if (isDbConfigured() && !isFallback) {
      try {
        await connectDB();
        await Story.findOneAndUpdate(
          { username: story.username },
          {
            username: story.username,
            narrative: story.narrative,
            personalityTag: story.personalityTag,
            techJourney: story.techJourney,
            headline: story.headline,
            strengths: story.strengths,
            uniqueSignals: story.uniqueSignals,
            generatedAt: story.generatedAt,
          },
          { upsert: true, new: true },
        ).exec();
      } catch (dbErr) {
        console.error("MongoDB write failed (continuing):", dbErr);
      }
    }

    return NextResponse.json(story);
  } catch (err) {
    if (err instanceof Error && err.message === "USER_NOT_FOUND") {
      return NextResponse.json(
        { error: "GitHub user not found" },
        { status: 404 },
      );
    }
    console.error("POST /api/story failed:", err);
    return NextResponse.json(
      { error: "Failed to generate story" },
      { status: 500 },
    );
  }
}
