import { permanentRedirect } from "next/navigation";
import { normalizeUsername } from "@/lib/username";

interface PageProps {
  params: Promise<{ username: string }>;
}

/**
 * Legacy story URL. Stories now live at /story/[username]; anything already
 * shared under /u/ redirects there permanently rather than 404ing.
 */
export default async function LegacyStoryPage({ params }: PageProps) {
  const { username } = await params;
  permanentRedirect(`/story/${encodeURIComponent(normalizeUsername(username))}`);
}
