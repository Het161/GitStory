/**
 * GitHub username rules: 1-39 chars, alphanumeric or single hyphens,
 * never starting or ending with a hyphen.
 */
const USERNAME_PATTERN =
  /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;

/**
 * Canonical cache key for a username: trimmed, `@`-stripped, lowercased.
 * GitHub usernames are case-insensitive, so this collapses `Torvalds` and
 * `torvalds` onto one cached story.
 */
export function normalizeUsername(raw: string): string {
  return raw.trim().replace(/^@+/, "").toLowerCase();
}

/**
 * True when `value` could be a real GitHub username. Callers must run this
 * before any GitHub or AI request so malformed input never costs an API call.
 */
export function isValidUsername(value: string): boolean {
  return USERNAME_PATTERN.test(value);
}
