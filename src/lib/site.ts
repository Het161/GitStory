/**
 * Absolute base URL for the deployment, used for canonical links, OG image
 * URLs, and the QR link printed into the PDF.
 *
 * `NEXT_PUBLIC_SITE_URL` wins so a custom domain can be pinned. Otherwise
 * Vercel's production domain is used on the server; the `NEXT_PUBLIC_`
 * prefix is what makes the value reachable from client components too.
 */
function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");

  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel.replace(/\/+$/, "")}`;

  return "http://localhost:3000";
}

export const SITE_URL = resolveSiteUrl();

/** Display form of the site URL, without the protocol. */
export const SITE_HOST = SITE_URL.replace(/^https?:\/\//, "");

/** Absolute permalink for a story. */
export function storyUrl(username: string): string {
  return `${SITE_URL}/story/${encodeURIComponent(username)}`;
}
