/**
 * Websites that are always restricted
 * whenever Focus Mode is active.
 *
 * Users cannot remove these domains.
 */

export const MANDATORY_BLOCKED_DOMAINS = [
  'instagram.com',
  'tiktok.com',
] as const;

/**
 * Optional websites that users can add.
 */
export const DEFAULT_OPTIONAL_BLOCKED_DOMAINS = [
  'facebook.com',
  'reddit.com',
  'x.com',
  'youtube.com',
] as const;