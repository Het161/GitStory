import { type NextRequest, NextResponse } from "next/server";
import {
  canRefresh,
  loadStory,
  readCachedStory,
  REFRESH_COOLDOWN_MS,
} from "@/lib/story-cache";
import { isValidUsername, normalizeUsername } from "@/lib/username";
import { timeAgo } from "@/lib/utils";

/**
 * POST /api/story/refresh  body: { username: string }
 *
 * Force-regenerates a story, but only once the cached copy is older than 24h.
 * Without that guard the button is a free "burn my GitHub quota and AI
 * tokens" lever for anyone who wants to hold it down.
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  let raw: string | undefined;
  try {
    const body = (await req.json()) as { username?: unknown };
    if (typeof body.username === "string") raw = body.username;
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 },
    );
  }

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
  if (cached && !canRefresh(cached.generatedAt)) {
    const readyAt = new Date(cached.generatedAt.getTime() + REFRESH_COOLDOWN_MS);
    return NextResponse.json(
      {
        error: `Already refreshed ${timeAgo(cached.generatedAt)}`,
        retryAfter: readyAt.toISOString(),
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(
            Math.max(1, Math.ceil((readyAt.getTime() - Date.now()) / 1000)),
          ),
        },
      },
    );
  }

  const result = await loadStory(username, { force: true });

  switch (result.status) {
    case "ok":
      return NextResponse.json({
        ok: true,
        generatedAt: result.generatedAt.toISOString(),
      });
    case "not-found":
      return NextResponse.json(
        { error: "GitHub user not found" },
        { status: 404 },
      );
    case "rate-limited":
      return NextResponse.json(
        { error: "GitHub rate limit reached" },
        { status: 429 },
      );
    default:
      return NextResponse.json(
        { error: "Couldn't rewrite this story" },
        { status: 500 },
      );
  }
}
