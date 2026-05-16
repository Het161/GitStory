import { type NextRequest, NextResponse } from "next/server";
import { fetchGitHubData } from "@/services/github.service";

/**
 * GET /api/github?username=xxx
 * Returns processed GitHub data for the given user.
 */
export async function GET(req: NextRequest): Promise<NextResponse> {
  const username = req.nextUrl.searchParams.get("username")?.trim();

  if (!username) {
    return NextResponse.json(
      { error: "Username is required" },
      { status: 400 },
    );
  }

  try {
    const data = await fetchGitHubData(username);
    return NextResponse.json(data);
  } catch (err) {
    if (err instanceof Error && err.message === "USER_NOT_FOUND") {
      return NextResponse.json(
        { error: "GitHub user not found" },
        { status: 404 },
      );
    }
    console.error("GET /api/github failed:", err);
    return NextResponse.json(
      { error: "Failed to fetch GitHub data" },
      { status: 500 },
    );
  }
}
