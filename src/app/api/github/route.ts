import { type NextRequest, NextResponse } from "next/server";
import { fetchGitHubData } from "@/services/github.service";
import { readCachedStory } from "@/lib/story-cache";
import { isValidUsername, normalizeUsername } from "@/lib/username";

/**
 * GET /api/github?username=xxx
 * Returns processed GitHub data for the given user, preferring the snapshot
 * stored alongside a cached story so repeat lookups cost no API quota.
 */
export async function GET(req: NextRequest): Promise<NextResponse> {
  const raw = req.nextUrl.searchParams.get("username");

  if (!raw) {
    return NextResponse.json(
      { error: "Username is required" },
      { status: 400 },
    );
  }

  const username = normalizeUsername(raw);
  if (!isValidUsername(username)) {
    return NextResponse.json(
      { error: "Not a valid GitHub username" },
      { status: 400 },
    );
  }

  const cached = await readCachedStory(username);
  if (cached) {
    return NextResponse.json(cached.github);
  }

  try {
    const data = await fetchGitHubData(username);
    return NextResponse.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (message === "USER_NOT_FOUND") {
      return NextResponse.json(
        { error: "GitHub user not found" },
        { status: 404 },
      );
    }
    if (message === "RATE_LIMITED") {
      return NextResponse.json(
        { error: "GitHub rate limit reached. Please try again shortly." },
        { status: 429 },
      );
    }
    console.error("GET /api/github failed:", err);
    return NextResponse.json(
      { error: "Failed to fetch GitHub data" },
      { status: 500 },
    );
  }
}
