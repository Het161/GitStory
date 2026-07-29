import { type NextRequest, NextResponse } from "next/server";
import { loadStory } from "@/lib/story-cache";

/**
 * POST /api/story  body: { username: string }
 * Returns a cached story (< 7 days old) or generates, persists, and returns
 * a new one. All caching, validation, and degradation lives in `loadStory`.
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  let username: string | undefined;
  try {
    const body = (await req.json()) as { username?: unknown };
    if (typeof body.username === "string") {
      username = body.username;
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

  const result = await loadStory(username);

  switch (result.status) {
    case "ok":
      return NextResponse.json(result.story);
    case "invalid":
      return NextResponse.json(
        { error: "Not a valid GitHub username" },
        { status: 400 },
      );
    case "not-found":
      return NextResponse.json(
        { error: "GitHub user not found" },
        { status: 404 },
      );
    case "rate-limited":
      return NextResponse.json(
        { error: "GitHub rate limit reached. Please try again shortly." },
        { status: 429 },
      );
    default:
      return NextResponse.json(
        { error: "Failed to generate story" },
        { status: 500 },
      );
  }
}
