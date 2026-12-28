/**
 * Translates a wildcard pattern into a full-string regular expression.
 *
 * Every regex metacharacter except `*` is escaped, so patterns like
 * `*://*.example.com/*` or `*://api.example.com/users*` match literally.
 */
export function globToRegExp(pattern: string): RegExp {
  const expression = pattern
    .replace(/[|\\{}[\]^$+?.]/gu, '\\$&')
    .replace(/\*/gu, '.*');

  return new RegExp(`^${expression}$`, 'u');
}

/** Matches a URL against a wildcard pattern where `*` stands for any text. */
export function matchesGlob(pattern: string, value: string): boolean {
  return globToRegExp(pattern).test(value);
}
